import React, { HTMLProps, KeyboardEventHandler, useId, useState } from "react";
import { useTranslation } from "react-i18next";
import classNames from "classnames";
import {
  DiffViewKind,
  EnrichedDiff,
  PrettyPrintedLine,
} from "../../../../model/code-diff";
import { DisplayHatBlock } from "../../HatBlock";
import {
  ActorKind,
  EventDescriptor,
} from "../../../../model/junior/structured-program";
import { highlightedPreEltsFromCode } from "../../../../model/highlight-as-ace";
import RawElement from "../../../RawElement";
import { assertNever } from "../../../../utils";

type ScriptDiffLine = PrettyPrintedLine<HTMLElement>;
type SetViewKindFun = (kind: DiffViewKind) => void;

type TabAndPanelIds = { tabId: string; panelId: string };
const tabAndPanelIds = (
  idNub: string,
  viewKind: DiffViewKind
): TabAndPanelIds => {
  const stem = `pytch:sbs-diff:${idNub}:${viewKind}`;
  return { tabId: `${stem}:tab`, panelId: `${stem}:tabpanel` };
};

const switchTabViaKeyFun: (
  setViewKind: SetViewKindFun
) => KeyboardEventHandler = (setViewKind) => (event) => {
  const currentFocusDiv = event.target as HTMLDivElement;

  const newFocusDiv = (() => {
    switch (event.key) {
      case "ArrowLeft":
      case "ArrowUp": {
        return currentFocusDiv.previousSibling;
      }
      case "ArrowRight":
      case "ArrowDown": {
        return currentFocusDiv.nextSibling;
      }
      default:
        return null;
    }
  })() as HTMLDivElement | null;

  if (newFocusDiv != null) {
    currentFocusDiv.tabIndex = -1;
    newFocusDiv.tabIndex = 0;
    newFocusDiv.focus();
    const innerDiv = newFocusDiv.firstChild as HTMLDivElement;
    setViewKind(innerDiv.dataset.viewKind as DiffViewKind);
  }
};

type DiffViewKindSelectorProps = {
  viewKind: DiffViewKind;
  setViewKind: SetViewKindFun;
  tabSetId: string;
};
const DiffViewKindSelector: React.FC<DiffViewKindSelectorProps> = ({
  viewKind,
  setViewKind,
  tabSetId,
}) => {
  const { t } = useTranslation("tutorials");

  const viewOption = (thisViewKind: DiffViewKind) => {
    const label = t(`script-diff.view-kind.${thisViewKind}`);
    const isActive = viewKind === thisViewKind;
    const classes = classNames("DiffViewKindOption", { isActive });
    const switchTabViaKey = switchTabViaKeyFun(setViewKind);
    const ids = tabAndPanelIds(tabSetId, thisViewKind);
    return (
      <li
        className="DiffViewKindOption-container"
        tabIndex={isActive ? 0 : -1}
        onKeyDown={switchTabViaKey}
        role="tab"
        id={ids.tabId}
        aria-controls={ids.panelId}
        aria-selected={isActive}
      >
        <div
          data-view-kind={thisViewKind}
          className={classes}
          onClick={() => setViewKind(thisViewKind)}
        >
          <span>{label}</span>
        </div>
      </li>
    );
  };

  return (
    <ul className="DiffViewKindSelector">
      {viewOption("bare-old")}
      {viewOption("old-diff")}
      {viewOption("new-diff")}
    </ul>
  );
};

type ScriptDiffViewLineProps = { line: ScriptDiffLine };
const ScriptDiffViewLine: React.FC<ScriptDiffViewLineProps> = ({ line }) => {
  const { t } = useTranslation("tutorials");
  switch (line.kind) {
    case "context":
    case "change":
    case "add":
    case "del":
      // HTMLElement instances cannot appear multiple times in the DOM,
      // so give a clone of the rich line's element to <RawElement>.
      return (
        <div className={line.kind}>
          <pre className="lineno">
            <code>{line.lineNumber}</code>
          </pre>
          <RawElement element={line.richLine.cloneNode(true) as HTMLElement} />
        </div>
      );
    case "add-padding":
    case "change-padding":
    case "del-padding": {
      const helpContent =
        line.helpTextKeyNub === ""
          ? ""
          : t(`script-diff.code-help.${line.helpTextKeyNub}` as const);
      return (
        <div className={line.kind}>
          <pre className="lineno" />
          <div>
            <pre>
              <code>{helpContent}</code>
            </pre>
          </div>
        </div>
      );
    }
    default:
      return assertNever(line);
  }
};

// The `tabSetIdNub` prop is optional because this component is used in
// two contexts.  One is for the three-tab mechanism for allowing the
// user to see bare-old/old/new code; in this case, we do need ARIA
// tab/tabpanel information.  The other is for adding a script in one go
// or changing a hatblock, when the component is used just to display
// the code; here it does not need tab/tabpanel info.
type ScriptDiffViewProps = {
  thisViewKind: DiffViewKind;
  activeViewKind: DiffViewKind;
  tabSetIdNub?: string;
  lines: Array<ScriptDiffLine>;
};
const ScriptDiffView: React.FC<ScriptDiffViewProps> = ({
  thisViewKind,
  activeViewKind,
  tabSetIdNub,
  lines,
}) => {
  const { t } = useTranslation("tutorials");
  const isActive = activeViewKind === thisViewKind;
  const classes = classNames("ScriptDiffView", { isActive });

  const rawContent = lines.map((line, idx) => (
    // eslint-disable-next-line @eslint-react/no-array-index-key
    <ScriptDiffViewLine key={idx} line={line} />
  ));

  // Special case for adding the first code to a currently-empty script:
  const contentIsEmpty = lines.length === 0;
  const isEmptyPureOld = contentIsEmpty && thisViewKind === "bare-old";
  const content = isEmptyPureOld ? (
    <div className="global-placeholder">
      <pre>
        <code>{t("script-diff.empty-placeholder")}</code>
      </pre>
    </div>
  ) : (
    rawContent
  );

  const tabProps: HTMLProps<HTMLDivElement> = (() => {
    if (tabSetIdNub == null) return {};

    const ids = tabAndPanelIds(tabSetIdNub, thisViewKind);
    return {
      role: "tabpanel",
      id: ids.panelId,
      "aria-labelledby": ids.tabId,
      "data-view-kind": thisViewKind,
    };
  })();

  return (
    <div className={classes} {...tabProps}>
      {content}
    </div>
  );
};

function enrichedDiff(oldCodeText: string, newCodeText: string) {
  return new EnrichedDiff(oldCodeText, newCodeText, highlightedPreEltsFromCode);
}

type ScriptCodeDiffProps = {
  richDiff: EnrichedDiff<HTMLElement>;
};
const ScriptCodeDiff: React.FC<ScriptCodeDiffProps> = ({ richDiff }) => {
  const [viewKind, setViewKind] = useState<DiffViewKind>("bare-old");
  const tabSetId = useId();
  return (
    <>
      <div className="code-representations">
        <ScriptDiffView
          thisViewKind="bare-old"
          activeViewKind={viewKind}
          tabSetIdNub={tabSetId}
          lines={richDiff.viewBareOld()}
        />
        <ScriptDiffView
          thisViewKind="old-diff"
          activeViewKind={viewKind}
          tabSetIdNub={tabSetId}
          lines={richDiff.viewOldDiff()}
        />
        <ScriptDiffView
          thisViewKind="new-diff"
          activeViewKind={viewKind}
          tabSetIdNub={tabSetId}
          lines={richDiff.viewNewDiff()}
        />
      </div>
      <DiffViewKindSelector {...{ viewKind, setViewKind, tabSetId }} />
    </>
  );
};

type ScriptDiffProps = {
  actorKind: ActorKind;
  event: EventDescriptor;
  oldCodeText: string;
  newCodeText: string;
};
export const ScriptDiff: React.FC<ScriptDiffProps> = (props) => {
  const diff = enrichedDiff(props.oldCodeText, props.newCodeText);
  return (
    <div className="ScriptDiff">
      <DisplayHatBlock
        actorKind={props.actorKind}
        event={props.event}
        variant="fully-specified"
      />
      <ScriptCodeDiff richDiff={diff} />
    </div>
  );
};

type DisplayScriptProps = {
  actorKind: ActorKind;
  event: EventDescriptor;
  codeText: string;
};
export const DisplayScript: React.FC<DisplayScriptProps> = ({
  actorKind,
  event,
  codeText,
}) => {
  // It's a bit clunky to use the diff machinery, but it does the job.
  const diff = enrichedDiff(codeText, "");
  const viewProps: ScriptDiffViewProps = {
    activeViewKind: "bare-old",
    thisViewKind: "bare-old",
    lines: diff.viewBareOld(),
  };

  return (
    <div className="ScriptDiff">
      <DisplayHatBlock
        actorKind={actorKind}
        event={event}
        variant="fully-specified"
      />
      <div className="code-representations">
        <ScriptDiffView {...viewProps} />
      </div>
    </div>
  );
};
