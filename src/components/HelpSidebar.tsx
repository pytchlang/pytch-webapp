import React, { useEffect, useId } from "react";
import { useTranslation } from "react-i18next";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
  BlockElementDescriptor,
  ElementArray,
  HelpContent,
  HelpContentFromContext,
  HelpElementDescriptor,
  HelpSectionContent,
  NonMethodBlockElementDescriptor,
  PurePythonElementDescriptor,
  RichPython,
  RichPythonFromKind,
  showEntryInContext,
  useDevWorkContext,
} from "../model/help-sidebar";
import { highlightedPreEltsFromCode } from "../model/highlight-as-ace";
import { assertNever, EmptyProps, failIfNull } from "../utils";
import classNames from "classnames";
import { useHelpHatBlockDrag } from "./Junior/hooks";
import { EventDescriptor } from "../model/junior/structured-program";
import { DevWorkContext, DevWorkContextOps } from "../model/dev-work-context";
import { kFocusGroupItemClassName } from "../model/junior/grouped-focus";
import { useFocusContext } from "./hooks/focus-steering";
import { FocusGroupContainer } from "./FocusGroupContainer";
import { useActionAsEffect } from "./hooks/use-action-as-effect";
import { RenderedExternalContent } from "./RenderedExternalContent";
import { MaybeSeizeFocus } from "./MaybeSeizeFocus";

interface IScratchAndPython {
  eventDescriptor?: EventDescriptor;
  scratch: SVGElement;
}

function helpElementsFromProps(props: {
  help: HelpContentFromContext;
  workContext: DevWorkContext;
}): ElementArray {
  const contextKey = DevWorkContextOps.asFlatKey(props.workContext);
  return failIfNull(
    props.help.get(contextKey),
    `no help content for kind "${contextKey}"`
  );
}

function richPythonFromProps(props: {
  richPython: RichPythonFromKind;
  workContext: DevWorkContext;
}): RichPython {
  const programKind = props.workContext.programKind;
  return failIfNull(
    props.richPython.get(programKind),
    `no Python code for kind "${programKind}"`
  );
}

type AccordionAngleSignifierProps = {
  wrap?: boolean;
};
const AccordionAngleSignifier: React.FC<AccordionAngleSignifierProps> = (
  props
) => {
  const wrap = props.wrap ?? false;

  const span = (
    <span className="accordion-signifier">
      <FontAwesomeIcon className="for-collapsed" icon="angle-right" />
      <FontAwesomeIcon className="for-expanded" icon="angle-down" />
    </span>
  );

  return wrap ? (
    <div className="accordion-signifier-container me-2">{span}</div>
  ) : (
    span
  );
};

const AccordionTextSignifier: React.FC<EmptyProps> = () => {
  const { t } = useTranslation("ide");

  // Hidden from assistive technology, which announces the <summary>'s
  // expanded/collapsed state itself.
  return (
    <div className="help-item-text-signifier" aria-hidden="true">
      <span className="for-collapsed">{t("help-sidebar.show-more")}</span>
      <span className="for-expanded">{t("help-sidebar.show-less")}</span>
    </div>
  );
};

/** The Scratch block of a help entry, draggable into the code if it is
 * a hat block in the per-method editor.  If `hiddenFromAT`, assistive
 * technology does not see the block, e.g., because the entry gives its
 * text another way. */
const ScratchBlockMaybeDraggable: React.FC<
  IScratchAndPython & {
    workContext: DevWorkContext;
    id?: string;
    hiddenFromAT?: boolean;
  }
> = (props) => {
  const scratchRef = React.useRef<HTMLDivElement>(null);

  // Fudge to indicate whether dragging should be possible:
  const eventDescriptor =
    props.workContext.programKind === "per-method"
      ? props.eventDescriptor
      : undefined;

  // TODO: Should we do something with dragProps?
  const [, dragRef] = useHelpHatBlockDrag(eventDescriptor);

  useEffect(() => {
    const scratchDiv = scratchRef.current;
    if (scratchDiv != null) {
      if (scratchDiv.hasAttribute("data-populated")) return;

      scratchDiv.appendChild(props.scratch);
      scratchDiv.setAttribute("data-populated", "");
    }
  });

  const draggableHatBlock = eventDescriptor != null;
  const dragDivClasses = classNames({ draggableHatBlock });

  // Only connect the drag source if dragging is possible; otherwise the
  // element is marked draggable for no reason.
  const mDragRef = draggableHatBlock ? dragRef : undefined;

  return (
    <div
      className={dragDivClasses}
      ref={mDragRef}
      aria-hidden={props.hiddenFromAT || undefined}
    >
      <div className="scratch-block-wrapper" id={props.id} ref={scratchRef} />
    </div>
  );
};

/** The detailed help for one item.  It is a focus-group item, so that
 * (when its item is expanded) keyboard and screen-reader users can
 * move focus to it with the arrow keys, and have it read out. */
const HelpText: React.FC<{ help: ElementArray }> = (props) => {
  const focusContext = useFocusContext();
  const helpRef = React.useRef<HTMLDivElement>(null);

  useEffect(() => {
    const helpDiv = helpRef.current;
    if (helpDiv != null) {
      if (helpDiv.hasAttribute("data-populated")) return;

      // Appending a child removes it from the collection it's part of, so
      // make clones of the original elements and append them instead.
      // Otherwise, roughly speaking, the help is populated the first time
      // it's rendered but not on subsequent renders.
      for (let i = 0; i < props.help.length; ++i)
        helpDiv.appendChild(props.help[i].cloneNode(true));

      helpDiv.setAttribute("data-populated", "");
    }
  });

  return (
    <div
      className={classNames("help-text", kFocusGroupItemClassName)}
      tabIndex={-1}
      onClick={focusContext.onGroupItemClick}
      ref={helpRef}
    />
  );
};

type HelpNodeSummaryProps = React.PropsWithChildren<{ labelledBy?: string }>;
const HelpNodeSummary: React.FC<HelpNodeSummaryProps> = ({
  labelledBy,
  children,
}) => {
  const focusContext = useFocusContext();
  return (
    <summary
      className={kFocusGroupItemClassName}
      tabIndex={-1}
      onClick={focusContext.onGroupItemClick}
      aria-labelledby={labelledBy}
    >
      {children}
    </summary>
  );
};

const RichPythonCode: React.FC<{ richPython: RichPython }> = ({
  richPython,
}) => {
  return richPython.map((fragment, idx) => {
    switch (fragment.kind) {
      case "literal":
        // eslint-disable-next-line @eslint-react/no-array-index-key
        return <span key={idx}>{fragment.value}</span>;
      case "meta-var":
        return (
          // eslint-disable-next-line @eslint-react/no-array-index-key
          <span key={idx} className="meta-var">
            {fragment.name}
          </span>
        );
      default:
        return assertNever(fragment);
    }
  });
};

const BlockElement: React.FC<
  BlockElementDescriptor & { workContext: DevWorkContext }
> = (props) => {
  const helpElements = helpElementsFromProps(props);
  const headingId = useId();
  const scratchId = useId();

  // This is a bit of a fudge but does the job.
  const hideDecorator =
    props.workContext.programKind === "per-method" &&
    props.python.startsWith("@pytch.when");

  // With no Python shown, the heading would be empty.  Give it the
  // Scratch block's text instead, hidden visually because the block is
  // shown just below.  Hide the block itself from assistive technology,
  // so its text is not given twice.
  const mHeader = (
    <h4 className="entry-heading has-python" id={headingId}>
      <AccordionAngleSignifier wrap />
      {hideDecorator ? (
        <span className="visually-hidden">
          {props.scratch.getAttribute("aria-label")}
        </span>
      ) : (
        <code onClick={(ev) => ev.preventDefault()}>
          <RichPythonCode richPython={props.richPython} />
        </code>
      )}
    </h4>
  );

  return (
    <details className="pytch-method">
      <HelpNodeSummary>
        {mHeader}
        <ScratchBlockMaybeDraggable
          workContext={props.workContext}
          eventDescriptor={props.eventDescriptor}
          scratch={props.scratch}
          id={scratchId}
          hiddenFromAT={hideDecorator}
        />
        <AccordionTextSignifier />
      </HelpNodeSummary>

      <HelpText help={helpElements} />
    </details>
  );
};

// This is clunky.  We want to mark some identifers as meta-variables,
// but also get the benefit of consistent syntax highlighting.  So the
// source JSON has identifiers of the form _MV_blah_blah_MV_ to signify
// a meta-variable, and the below function strips the _MV_ affixes and
// adds a class to that span.
const kMetaVarIdentifierRegExp = new RegExp("^_MV_(.*)_MV_$");
const patchMetaVars = (lineElt: HTMLPreElement): void => {
  let codeElt = lineElt.childNodes[0] as HTMLElement;
  codeElt.childNodes.forEach((child) => {
    const span = child as HTMLSpanElement;
    const text = span.innerText;
    const reMatches = kMetaVarIdentifierRegExp.exec(text);
    if (reMatches != null) {
      span.innerText = reMatches[1];
      span.removeAttribute("style");
      span.classList.add("meta-var");
    }
  });
};

const NonMethodBlockElement: React.FC<
  NonMethodBlockElementDescriptor & { workContext: DevWorkContext }
> = (props) => {
  const helpElements = helpElementsFromProps(props);

  const populateHighlightedCode = (preElt: HTMLPreElement) => {
    if (preElt == null) return;
    if (preElt.hasAttribute("data-code-populated")) return;
    if (props.python == null) return; // Shouldn't happen
    const codeLineElts = highlightedPreEltsFromCode(props.python);
    codeLineElts.forEach(patchMetaVars);
    codeLineElts.forEach((elt) => preElt.appendChild(elt));
    preElt.setAttribute("data-code-populated", "yes");
  };

  const maybePythonDiv =
    props.python == null ? null : (
      <div className="python" onClick={(ev) => ev.preventDefault()}>
        <pre
          className="help-sidebar-example-snippet"
          ref={populateHighlightedCode}
        />
      </div>
    );

  return (
    <details className="pytch-method">
      <HelpNodeSummary>
        <h4 className="entry-heading non-method">
          <AccordionAngleSignifier wrap />
          {props.heading}
        </h4>

        {maybePythonDiv}

        <ScratchBlockMaybeDraggable
          workContext={props.workContext}
          scratch={props.scratch}
        />
        <AccordionTextSignifier />
      </HelpNodeSummary>

      <HelpText help={helpElements} />
    </details>
  );
};

const PythonAndButtons: React.FC<{
  richPython: RichPython;
}> = (props) => (
  <>
    <h4 className="entry-heading has-python">
      <AccordionAngleSignifier wrap />
      <code>
        <RichPythonCode richPython={props.richPython} />
      </code>
    </h4>
    <div className="python-with-buttons">
      <div />
    </div>
  </>
);

const PurePythonElement: React.FC<
  PurePythonElementDescriptor & { workContext: DevWorkContext }
> = (props) => {
  const helpElements = helpElementsFromProps(props);
  const richPython = richPythonFromProps(props);

  return (
    <details className="pytch-method">
      <HelpNodeSummary>
        <PythonAndButtons richPython={richPython} />
        <AccordionTextSignifier />
      </HelpNodeSummary>
      <HelpText help={helpElements} />
    </details>
  );
};

type HelpElementProps = {
  key: string;
  workContext: DevWorkContext;
};
const HelpElement: React.FC<HelpElementDescriptor & HelpElementProps> = (
  props
) => {
  if (!showEntryInContext(props.forActorKinds, props.workContext)) {
    return false;
  }

  switch (props.kind) {
    case "heading":
      // All "heading" entries should only have been used to create new
      // HelpSectionContent instances; they should not have ended up as
      // entries themselves.  See `groupHelpIntoSections()`.
      throw new Error('unexpected "heading" entry');
    case "block":
      return <BlockElement {...props} />;
    case "non-method-block":
      return <NonMethodBlockElement {...props} />;
    case "pure-python":
      return <PurePythonElement {...props} />;
    default:
      return assertNever(props);
  }
};

type HelpSidebarSectionProps = HelpSectionContent & {
  workContext: DevWorkContext;
};

function sectionHasNoEntries(
  sectionSlug: string,
  entries: Array<HelpElementDescriptor>,
  workContext: DevWorkContext
): boolean {
  const noEntries = entries.every(
    (entry) => !showEntryInContext(entry.forActorKinds, workContext)
  );

  const expNoEntries =
    sectionSlug === "motion" &&
    workContext.programKind === "per-method" &&
    workContext.actorKind === "stage";

  if (noEntries !== expNoEntries)
    throw new Error(
      `noEntries=${noEntries} but expecting ${expNoEntries}` +
        ` for section "${sectionSlug}"` +
        ` in context "${JSON.stringify(workContext)}"`
    );

  return noEntries;
}

const HelpSidebarSection: React.FC<HelpSidebarSectionProps> = ({
  sectionSlug,
  sectionHeading,
  entries,
  workContext,
}) => {
  const workContextKey = DevWorkContextOps.asFlatKey(workContext);
  const renderedEntries = entries.map((entry, idx) => (
    <HelpElement
      // eslint-disable-next-line @eslint-react/no-array-index-key
      key={`${sectionSlug}-${idx}-${workContextKey}`}
      {...entry}
      workContext={workContext}
    />
  ));

  const { t } = useTranslation("ide");
  const noEntries = sectionHasNoEntries(sectionSlug, entries, workContext);
  const content = noEntries ? (
    <p className="no-help-entries-help">{t("help-sidebar.stage-no-motion")}</p>
  ) : (
    renderedEntries
  );

  const categoryClass = `category-${sectionSlug}`;
  const className = classNames("HelpSidebarSection", categoryClass);
  return (
    <details className={className}>
      <HelpNodeSummary>
        <h3 className="section-heading">
          <AccordionAngleSignifier />
          <span className="content">{sectionHeading}</span>
        </h3>
      </HelpNodeSummary>
      {content}
    </details>
  );
};

type HelpSidebarContentProps = { content: HelpContent };
const HelpSidebarContent: React.FC<HelpSidebarContentProps> = ({ content }) => {
  const focusContext = useFocusContext();
  const workContext = useDevWorkContext();
  const ctxString = DevWorkContextOps.asFlatKey(workContext);

  const groupedFocusKey = `HelpSidebar/${ctxString}`;

  // Ideally we would send focus to the previously-bookmarked item, or
  // to the containing heading of that item, but for now we at least
  // give something sensible the focus.
  const focusFirst = () => {
    focusContext.setBookmark(groupedFocusKey, 0);
    focusContext.focusBookmarkedItem("gfs__help");
  };

  return (
    <FocusGroupContainer
      className="gfs__help__container"
      groupedFocusKey={groupedFocusKey}
    >
      <MaybeSeizeFocus target="activity-content" doFocus={focusFirst} />
      {content.map((section) => {
        return (
          <HelpSidebarSection
            key={section.sectionSlug}
            sectionSlug={section.sectionSlug}
            sectionHeading={section.sectionHeading}
            entries={section.entries}
            workContext={workContext}
          ></HelpSidebarSection>
        );
      })}
    </FocusGroupContainer>
  );
};

export const HelpSidebar = () => {
  useActionAsEffect(
    (actions) => actions.ideLayout.helpSidebar.maybeLoadContent
  );

  return (
    <div className="HelpSidebar">
      <div className="content">
        <div className="inner-content">
          <RenderedExternalContent
            fetchStateMapper={(state) =>
              state.ideLayout.helpSidebar.contentFetchState
            }
            contentComponent={HelpSidebarContent}
            resourceKeySuffix="help-sidebar"
            errorFocusTarget="activity-content"
          />
        </div>
      </div>
    </div>
  );
};
