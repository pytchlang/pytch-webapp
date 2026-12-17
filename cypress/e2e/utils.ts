import JSZip from "jszip";
import { PytchProgramKind } from "../../src/model/pytch-program-types";
import { assertNever, promiseAndResolve } from "../../src/utils";
import * as layout from "../../src/layout-constants";
import { ActivityBarTabKey } from "../../src/model/junior/edit-state";

export const kExpNTutorials = 19;
export const kExpNMediaLibEntries = 56;

/** Set up request intercepts for a specimen for use in tests. */
export function initSpecimenIntercepts() {
  cy.intercept("GET", "**/hello-world-lesson.zip", {
    fixture: "lesson-specimens/hello-world-lesson.zip",
  });
  cy.intercept("GET", "**/_by_content_hash_/*f4db652fe09e1663.zip", {
    fixture: "lesson-specimens/hello-world-lesson.zip",
  });
  cy.intercept("GET", "**/per-method-blue-invaders.zip", {
    fixture: "lesson-specimens/per-method-blue-invaders.zip",
  });
  cy.intercept("GET", "**/_by_content_hash_/*051713cf816591ae.zip", {
    fixture: "lesson-specimens/per-method-blue-invaders.zip",
  });
}

/** Clear the browser's HTTP cache.  A response served from the cache
 * never reaches Cypress's proxy, so a `cy.intercept()` for a resource
 * fetched by an earlier test would otherwise have no effect.  Only
 * works for Chromium-based browsers. */
export function clearBrowserCache() {
  cy.wrap(
    Cypress.automation("remote:debugger:protocol", {
      command: "Network.clearBrowserCache",
    })
  );
}

/** Make GET requests matching `url` fail with "404 Not Found".  Clear
 * the browser cache first, so a cached copy can't bypass the intercept.
 * Returns the `cy.intercept()` chain, so the caller can add an alias. */
export function interceptGetAsNotFound(url: string | RegExp) {
  clearBrowserCache();
  return cy.intercept("GET", url, { statusCode: 404, body: "404 Not Found!" });
}

/** Hold back GET requests matching `url` until the returned function is
 * called, then let them proceed: to an earlier matching intercept if
 * there is one, otherwise to the server.  Clear the browser cache
 * first, so a cached copy can't bypass the intercept.
 *
 * The caller should release the requests at the right point in the
 * Cypress command queue, i.e., with `cy.then(release)`. */
export function interceptGetWithGate(url: string | RegExp) {
  const { promise: gate, resolve: release } = promiseAndResolve();
  clearBrowserCache();

  // Cypress waits for a Promise returned by the request handler before
  // passing the request on.
  cy.intercept("GET", url, () => gate);

  return release;
}

export const kFlatLessonUrl = "/lesson/hello-world-lesson";
export const kPerMethodLessonUrl = "/lesson/per-method-blue-invaders";
export const kPerMethodProjectName = "Script-by-script Blue Invaders";

// Widths, in px, in the IDE layout, for working out which viewport
// width gives a particular stage width.

/** Assumed root font size. */
const kPxPerRem = 16;

export const kActivityBarWidth = layout.activityBarWidthRem * kPxPerRem;
/** The width of the help sidebar, which is also the width of other
 * activity content, e.g., key-nav help and the language chooser. */
export const kHelpSidebarContentWidth =
  layout.helpSidebarContentWidthRem * kPxPerRem;
/** The min width of the code editor column. */
export const kMinCodeEditorWidth =
  layout.minActorPropertiesWidthRem * kPxPerRem;
export const kStageWithControlsPadding = layout.stageWithControlsPaddingPx;
/** Width of the stage column beyond that of the stage itself; follows
 * `stage-column-width()` in pytch-variables.scss. */
export const kStageColumnExtraWidth =
  2 * layout.canvasBorderPx +
  2 * layout.stageWithControlsPaddingPx +
  layout.panelDividerBorderPx;
export const kMinIDEStageWidth = layout.minIDEStageWidth;
export const kMaxIDEStageWidth = layout.stageWidth;

/** Activity content, as it affects the width available for the stage.
 * The "sidebar" kind has the width of the help sidebar.  (Lesson and
 * tutorial content share space with the code editor, so are not
 * covered.) */
export type ActivityContentWidthKind = "collapsed" | "sidebar";

/** Return the viewport width at which the stage has the given `width`,
 * if the activity content is of the given kind.  The `width` must be
 * within the stage's bounds; outside the range of viewport widths so
 * given, the stage width is clamped to those bounds. */
export function viewportWidthForStageWidth(
  width: number,
  activityContent: ActivityContentWidthKind
): number {
  const activityContentWidth = (() => {
    switch (activityContent) {
      case "collapsed":
        return 0;
      case "sidebar":
        return kHelpSidebarContentWidth;
      default:
        return assertNever(activityContent);
    }
  })();

  return (
    kActivityBarWidth +
    activityContentWidth +
    kMinCodeEditorWidth +
    kStageColumnExtraWidth +
    width
  );
}

/** Set the viewport width so that the stage has the given `width`, if
 * the activity content is of the given kind, and wait for the stage to
 * have that width. */
export function setStageWidthViaViewport(
  width: number,
  activityContent: ActivityContentWidthKind
) {
  cy.viewport(viewportWidthForStageWidth(width, activityContent), 960);
  cy.get("#pytch-canvas").should("have.attr", "width", `${width}`);
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function setInstantDelays(window: any) {
  window.PYTCH_CYPRESS.instantDelays = true;
}

/** Object with function properties to help with testing behaviour of
 * the Save button.  In most cases, tests should be able to use:
 *
 * * `shouldReactToInteraction(interaction)` — assert that the Save
 *   button is unlit; perform the given `interaction()`; assert that the
 *   Save button is lit; click it; assert that it's not lit.
 *
 * The following finer-grained functions also exist if more control is
 * needed:
 *
 * * `click()` — click the Save button
 * * `shouldShowNoUnsavedChanges()` — assert that the Save button is in
 *   its normal, unhighlighted state, indicating that there are no
 *   unsaved changes
 * * `shouldShowUnsavedChanges()` — assert that the Save button is in
 *   its highlighted state, indicating that there **are** unsaved
 *   changes
 *   */
export const saveButton = (() => {
  const button = () => cy.get("button.save-button");
  const assertClass = (cls: string) => () => button().should("have.class", cls);

  const click = () => button().click();
  const shouldShowNoUnsavedChanges = assertClass("no-changes-since-last-save");
  const shouldShowUnsavedChanges = assertClass("unsaved-changes-exist");

  return {
    click,
    shouldShowNoUnsavedChanges,
    shouldShowUnsavedChanges,
    shouldReactToInteraction(interaction: () => void) {
      shouldShowNoUnsavedChanges();
      interaction();
      shouldShowUnsavedChanges();
      click();
      shouldShowNoUnsavedChanges();
    },
  };
})();

/** Set up a Cypress `intercept()` for the demo zipfile whose filename
 * has the given `demoStem`. */
export function interceptDemoZipfile(demoStem: string) {
  cy.intercept("GET", `**/fake-build-id-for-tests/${demoStem}.zip`, {
    fixture: `project-zipfiles/${demoStem}.zip`,
  });
}

/** Assuming we're on the "My projects" page, click the project card at
 * the given `projectIndex`.  This will open the project if we're not in
 * "selection mode", or toggle the selection status of that project if
 * we are in "selection mode". */
export const clickProjectCard = (projectIndex: number) => {
  cy.get(".ProjectList ol li").eq(projectIndex).click();
};

/** Assuming we're on the "My projects" page, focus the project card at
 * the given `projectIndex` by clicking.  We can't click on the body of
 * the card because that would open the project.  Instead we, by
 * default, click on the context-menu dropdown toggle.  By passing
 * `clickTarget` as `"select-toggle"`, instead click on the check-circle
 * which allows selection of (multiple) projects ready for deletion. */
export const focusProjectCardViaMouse = (
  projectIndex: number,
  clickTarget: "ccmenu-toggle" | "select-toggle" = "ccmenu-toggle"
) => {
  const clickTargetClass =
    clickTarget === "ccmenu-toggle" ? "dropdown-toggle" : "selection-check";

  // Selection toggle only appears on hover; we need to force the click:
  const clickOpts = { force: clickTarget === "select-toggle" };

  cy.get(".ProjectList ol li")
    .eq(projectIndex)
    .find(`.${clickTargetClass}`)
    .as("click-tgt")
    .click(clickOpts);
  cy.get("@click-tgt").click(clickOpts);
};

/** Assuming we're on the "My projects" page, open the dropdown menu for
 * the unique project whose name matches the given `projectName`, and
 * choose the unique dropdown item whose name matches the given
 * `actionName`. */
export const launchProjectInListDropdownAction = (
  projectName: string,
  actionName: string
) => {
  cy.get(".project-name")
    .contains(projectName)
    .should("have.length", 1)
    .parent()
    .parent()
    .parent()
    .within(() => {
      cy.get(".dropdown").click();
      cy.contains(actionName).should("have.length", 1).click();
    });
  cy.get(".modal").should("have.length", 1).should("be.visible");
};

/** Assuming we're on the "My projects" page, select (for potential
 * deletion) the unique project matching the given `name`. */
export const selectUniqueProject = (name: string) => {
  cy.contains(name)
    .should("have.length", 1)
    .parent()
    .parent()
    .find("span.selection-check")
    // "force" in case list is long and project is out of viewport:
    .click({ force: true });
};

/** Assuming we're on the "My projects" page, assert that there are the
 * given number `expNProjects` of project cards, and that exactly those
 * with indexes in the given `expSelectedIdxs` are selected.  (The
 * elements of `expSelectedIdxs` should be unique and in increasing
 * order.) */
export function assertProjectsSelected(
  expNProjects: number,
  expSelectedIdxs: Array<number>
) {
  cy.get(".ProjectList .selection-check")
    .should("have.length", expNProjects)
    .then(($spans) => {
      const spans = Array.from($spans);

      const isSelected = spans.map((span) =>
        span.classList.contains("selected")
      );
      const selectedIdxs = isSelected
        .map((isSelected, idx) => ({ isSelected, idx }))
        .filter(({ isSelected }) => isSelected)
        .map(({ idx }) => idx);
      cy.wrap(selectedIdxs).should("deep.equal", expSelectedIdxs);

      const nSelected = expSelectedIdxs.length;

      if (nSelected === 0) {
        cy.get(".ProjectList .buttons")
          .should("have.length", 1)
          .should("not.have.class", "some-selected");
      } else {
        cy.get(".ProjectList .buttons.some-selected .intro span").should(
          "have.text",
          nSelected.toString()
        );
      }
    });
}

/** Assuming we're on the "Tutorials" page, launch the Share modal for
 * the unique tutorial with the given `slug`. */
export const launchShareTutorialModal = (slug: string) => {
  cy.get(`ul.tutorial-list li div[data-slug="${slug}"]`)
    .should("have.length", 1)
    .find("button")
    .contains("Share")
    .click();
};

/** Assuming we're on the "My project" page, launch the "Create project"
 * modal and, if `name` is supplied, type that `name` into the text-box
 * to provide a name for the to-be-created project. */
export function launchCreateProjectModal(name?: string) {
  cy.get("button").contains("Create new").click();
  if (name != null) {
    cy.get("input[type=text]").clear().type(name);
  }
}

export function assertOnHomepage() {
  cy.get(".welcome-text .CodingJourney");
}

/** Assert that no modal dialogs are visible. */
export function assertNoModal() {
  cy.get(".modal-dialog").should("not.exist");
}

/** Assert that at least one modal dialog is visible, and that the first
 * such has the given `expTitle` as its title.  (Usually at most one
 * modal dialog can exist, but in rare instances there can be "stacked"
 * modals; this is why we look at the first one only).
 * */
export function assertModalWithTitle(expTitle: string) {
  cy.get(".modal-title").eq(0).should("have.text", expTitle);
}

/** Assert that text satisfying a predicate has been copied to the
 * clipboard.  The predicate can be given in either of the following
 * ways.
 *
 * * as a fixed string, in which case the copied text must equal the
 *   given string;
 * * as a predicate function which accepts the copied text and returns
 *   `true`/`false` according to whether that string is as expected.
 *
 * (Note that this test cannot actually inspect the contents of the
 * clipboard, so it relies on the code under test using the utility
 * function `copyTextToClipboard()`.)
 * */
export function assertCopiedText(textIsExpected: (t: string) => boolean): void;
export function assertCopiedText(expectedText: string): void;
export function assertCopiedText(match: string | ((text: string) => boolean)) {
  const textIsExpected =
    typeof match === "string" ? (t: string) => t === match : match;

  cy.waitUntil(() =>
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    cy.window().then((win: any) => {
      const copiedText: string = win["PYTCH_CYPRESS"]["latestTextCopied"] ?? "";
      return textIsExpected(copiedText);
    })
  );
}

/** Assert that the webapp is on the front (welcome) page. */
export function assertOnFrontPage() {
  cy.get(".welcome-text header .content-text h1").should("have.text", "Pytch");
}

/** Visit the front page and wait until it has rendered, so that, e.g.,
 * Tab presses are not lost while it is still loading. */
export function visitFrontPage() {
  cy.visit("/");
  assertOnFrontPage();
}

/** Assert that the webapp is on the IDE for a program of the given
 * `programKind`, and that the program has finished loading. */
export function assertInIDE(programKind: PytchProgramKind) {
  switch (programKind) {
    case "flat":
      cy.get(".EditorAndOutErr > .CodeEditor");
      cy.get(".StageAndActorsOrAssets").contains("Images and sounds");
      break;
    case "per-method":
      cy.get(".EditorAndOutErr > .Junior-ActorProperties-container");
      cy.get(".StageAndActorsOrAssets").contains("Stage and sprites");
      break;
    default:
      assertNever(programKind);
  }

  // Check this last: before the IDE has rendered, there is no overlay,
  // so the assertion would pass at once.
  cy.get(".ReadOnlyOverlay").should("not.exist");
}

/** Get (as Cypress subject) the button of the activity-bar tab with
 * the given key. */
export const getActivityBarTab = (tab: ActivityBarTabKey) =>
  cy.get(`button[data-activity-bar-tab="${tab}"]`);

/** Click the activity-bar tab with the given key.  This expands that
 * tab's activity content if it is collapsed or showing another tab's
 * content, but collapses it if it is already showing that tab's. */
export function clickActivityTab(tab: ActivityBarTabKey) {
  getActivityBarTab(tab).click();
}

/** Assuming that the webapp is in the IDE for a project which is
 * tracking (or linked to) a tutorial, use the progress trail to jump to
 * the chapter at the given `chapterIndex`. */
export function jumpToTutorialChapter(chapterIndex: number) {
  const selector = `.progress-node-hover-target[data-chapter-index="${chapterIndex}"]`;
  cy.get(selector).click();
}

/** Assuming that the webapp is in the IDE for a project which
 * supposedly has some linked content, assert that there was in fact an
 * error loading the content, with technical details matching the given
 * reg-exp `match`. */
export function assertShowsLinkedContentError(match: RegExp) {
  cy.get(".ActivityContent .ErrorMessageDisplay .error-message").contains(
    match
  );
}

////////////////////////////////////////////////////////////////////////

export function withDownloadedZipfile(
  launchMethod: "click" | "enter",
  fn: (fileFromZip: (path: string) => JSZip.JSZipObject) => void
) {
  cy.pytchChooseDropdownEntry("Download");
  // We have 'instant delays', so never see the "Preparing" bit.
  cy.contains("Download zipfile");

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  cy.window().then(async (window: any) => {
    let pytchCypress = window["PYTCH_CYPRESS"];
    pytchCypress["latestDownloadZipfile"] = null;

    cy.get(".modal-body input").type(`{selectAll}cool-project`);

    if (launchMethod === "click") {
      cy.get("button").contains("Download").click();
    } else {
      cy.get(".modal-body input").type("{enter}");
    }

    const latestDownload = () => pytchCypress["latestDownloadZipfile"];
    cy.waitUntil(() => latestDownload() != null).then(async () => {
      const download = latestDownload();

      expect(download.filename).equal("cool-project.zip");

      const blob = download.blob;
      const zipFile = await JSZip().loadAsync(blob);

      const existingFile = (path: string): JSZip.JSZipObject => {
        // Unclear why TypeScript tells me this returns JSZipObject
        // when the type file says it return JSZipObject | null.
        const obj = zipFile.file(path);
        // eslint-disable-next-line @typescript-eslint/no-unused-expressions
        expect(obj, `file "${path}" within zip`).not.null;

        // TypeScript doesn't understand Cypress control flow, so cast:
        return obj as JSZip.JSZipObject;
      };

      fn(existingFile);
    });
  });
}

////////////////////////////////////////////////////////////////////////

const kInterceptTargetFromZipfile = new Map<string, string>([
  ["v4-jr-linked-to-specimen.zip", "per-method-blue-invaders.zip"],
  ["v4-flat-linked-to-specimen.zip", "hello-world-lesson.zip"],
]);

export function initSpecimenInterceptAndUpload(zipBasename: string): void {
  const mTargetBasename = kInterceptTargetFromZipfile.get(zipBasename);
  if (mTargetBasename == null) {
    throw new Error(`zip basename "${zipBasename}" not found in map`);
  }

  cy.intercept("GET", "**/_by_content_hash_/1234.zip", {
    fixture: `lesson-specimens/${mTargetBasename}`,
  });
  cy.pytchTryUploadZipfiles([zipBasename]);
}

////////////////////////////////////////////////////////////////////////

interface IWindowWithGatedDelay {
  PYTCH_CYPRESS: { liveGatedDelay?: GatedDelay };
}

export class GatedDelay {
  delayPromise: Promise<void>;
  resolveDelay: () => void;
  window: IWindowWithGatedDelay;

  constructor(window: IWindowWithGatedDelay) {
    const { promise, resolve } = promiseAndResolve();
    this.delayPromise = promise;
    this.resolveDelay = resolve;
    this.window = window;
  }

  release() {
    this.resolveDelay();
    delete this.window.PYTCH_CYPRESS["liveGatedDelay"];
  }

  static installNew(win: IWindowWithGatedDelay) {
    const gatedDelay = new GatedDelay(win);
    win.PYTCH_CYPRESS["liveGatedDelay"] = gatedDelay;
    return gatedDelay;
  }
}

////////////////////////////////////////////////////////////////////////

// Chrome DevTools Protocol; only available in Chromium-based browsers.
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const cdpCommand = (command: string, params: any = {}): Promise<any> =>
  Cypress.automation("remote:debugger:protocol", { command, params });

async function computedAccessibleName(elt: HTMLElement): Promise<string> {
  // The app is in an iframe, which DOM.querySelector() does not search,
  // so mark the element and find it with DOM.performSearch() instead.
  const kProbeAttr = "data-cypress-accessible-name-probe";
  elt.setAttribute(kProbeAttr, "");
  try {
    await cdpCommand("Accessibility.enable");
    await cdpCommand("DOM.getDocument", { depth: -1, pierce: true });
    const { searchId, resultCount } = await cdpCommand("DOM.performSearch", {
      query: `[${kProbeAttr}]`,
    });
    if (resultCount !== 1)
      throw new Error(`found ${resultCount} probed elements; expected 1`);
    const { nodeIds } = await cdpCommand("DOM.getSearchResults", {
      searchId,
      fromIndex: 0,
      toIndex: 1,
    });
    await cdpCommand("DOM.discardSearchResults", { searchId });
    const { nodes } = await cdpCommand("Accessibility.getPartialAXTree", {
      nodeId: nodeIds[0],
      fetchRelatives: false,
    });
    return nodes[0].name?.value ?? "";
  } finally {
    elt.removeAttribute(kProbeAttr);
  }
}

/** Assert that the subject element has the given accessible name, as
 * computed by the browser. */
export function assertAccessibleName(
  subject: Cypress.Chainable<JQuery<HTMLElement>>,
  expName: string
) {
  subject.should("have.length", 1).then((elts) => {
    cy.wrap(computedAccessibleName(elts[0])).should("equal", expName);
  });
}

/** Assert that the one element yielded by `chain` has an accessible
 * description, via a single `aria-describedby` id, containing the given
 * text. */
export function assertDescriptionContains(
  chain: Cypress.Chainable<JQuery<HTMLElement>>,
  expText: string
) {
  chain
    .should("have.length", 1)
    .invoke("attr", "aria-describedby")
    .then((descrId) => {
      cy.get(`[id="${descrId}"]`).should("contain.text", expText);
    });
}

/** Assert that the page's headings form a valid outline: exactly one
 * H1, and no heading more than one level below the heading before it
 * (e.g., no H1 then H3).  Headings are `h1`–`h6` elements and elements
 * with `role="heading"`, in document order, including visually-hidden
 * ones but not ones which are not rendered at all (e.g., inside a
 * `display: none` element). */
export function assertHeadingOutline() {
  const headingLevel = (elt: Element) => {
    const ariaLevel = elt.getAttribute("aria-level");
    if (ariaLevel != null) {
      return parseInt(ariaLevel);
    }
    const match = /^H([1-6])$/.exec(elt.tagName);
    // A role="heading" element with no aria-level has level 2.
    return match == null ? 2 : parseInt(match[1]);
  };

  cy.get("body").should(($body) => {
    const elts = Array.from(
      $body[0].querySelectorAll("h1, h2, h3, h4, h5, h6, [role=heading]")
    ).filter((elt) => elt.getClientRects().length > 0);

    const headings = elts.map((elt) => ({
      level: headingLevel(elt),
      text: (elt.textContent ?? "").trim(),
    }));
    const outline = headings
      .map((h) => `${"  ".repeat(h.level - 1)}H${h.level} ${h.text}`)
      .join("\n");

    const nH1s = headings.filter((h) => h.level === 1).length;
    expect(nH1s, `number of H1s in outline\n${outline}\n`).to.equal(1);

    let prevLevel = 0;
    for (const heading of headings) {
      const label = `level of "${heading.text}" (after H${prevLevel})`;
      expect(heading.level, label).to.be.at.most(prevLevel + 1);
      prevLevel = heading.level;
    }
  });
}

/** Return the code of a Pytch program with one sprite, "Interviewer",
 * which asks questions.  Pressing "a" makes it ask "name?" and then
 * print the answer as `name Ben`.  Pressing "b" makes it ask "name?"
 * then "age?", and print `name Ben age 47`.  If `startShown` is true,
 * the sprite is shown, so its questions appear in speech bubbles.
 * Otherwise they appear as the prompt of the question input panel.
 *
 * Pressing "h" hides the sprite; "v" makes it visible.  Pressing "s"
 * makes it say "hello"; "n" makes it say nothing. */
export function interviewerProgram(startShown: boolean): string {
  return `
    import pytch

    class Interviewer(pytch.Sprite):
      Costumes = ["red-rectangle-80-60.png"]
      start_shown = ${startShown ? "True" : "False"}

      @pytch.when_key_pressed("a")
      def ask_one_question(self):
        name = self.ask_and_wait("name?")
        print(f"name {name}")

      @pytch.when_key_pressed("b")
      def ask_two_questions(self):
        name = self.ask_and_wait("name?")
        age = self.ask_and_wait("age?")
        print(f"name {name} age {age}")

      @pytch.when_key_pressed("h")
      def become_hidden(self):
        self.hide()

      @pytch.when_key_pressed("v")
      def become_visible(self):
        self.show()

      @pytch.when_key_pressed("s")
      def say_hello(self):
        self.say("hello")

      @pytch.when_key_pressed("n")
      def say_nothing(self):
        self.say("")
  `;
}
