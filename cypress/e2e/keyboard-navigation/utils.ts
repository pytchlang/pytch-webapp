import { DiffViewKind } from "../../../src/model/code-diff";
import {
  ActivityBarTabKey,
  ActorPropertiesTabKey,
  InfoPanelTabKey,
} from "../../../src/model/junior/edit-state";
import { SkipLinkFocusTarget } from "../../../src/model/junior/global-steer-focus";
import { keyInLayoutLocator } from "../../../src/model/junior/keyboard-layout";
import { assertNever } from "../../../src/utils";
import { getActivityBarTab } from "../utils";

export type KeyOrShortcut = Parameters<typeof cy.realPress>[0];

export const kShiftTab: KeyOrShortcut = ["Shift", "Tab"];
export const kShiftF10: KeyOrShortcut = ["Shift", "F10"];
export const kCtrlSlash: KeyOrShortcut = ["Control", "/"];
export const kCtrlDot: KeyOrShortcut = ["Control", "."];
export const kContextMenu: KeyOrShortcut = "ContextMenu";
export const kAltArrowUp: KeyOrShortcut = ["Alt", "ArrowUp"];
export const kAltArrowDown: KeyOrShortcut = ["Alt", "ArrowDown"];
export const kAltArrowLeft: KeyOrShortcut = ["Alt", "ArrowLeft"];
export const kAltArrowRight: KeyOrShortcut = ["Alt", "ArrowRight"];

export function realPress(keyOrShortcut: KeyOrShortcut, nTimes?: number) {
  nTimes ??= 1;
  for (let _i = 0; _i !== nTimes; ++_i) {
    cy.realPress(keyOrShortcut);
  }
}

////////////////////////////////////////////////////////////////////////

export function activateFlatAsset(assetIdx: number): void {
  const childIdx1b = assetIdx + 1;
  cy.get(`.AssetCardList *:nth-child(${childIdx1b}) .AssetCard`).click();
}

////////////////////////////////////////////////////////////////////////

export function activateActivityViaTab(tab: ActivityBarTabKey) {
  getActivityBarTab(tab).click();
}

////////////////////////////////////////////////////////////////////////

export function activateHatBlockOption(optionIdx: number): void {
  cy.get(".EventKindOption").eq(optionIdx).click();
}

export function activateKeyPressedOption(browserKeyName: string): void {
  const selector = keyPressedOptionSelector(browserKeyName);
  cy.get(selector).click();
}

////////////////////////////////////////////////////////////////////////

export function toggleAllAssetsVsTutorialOnly(
  expectedNewState: boolean,
  expNewNEntries: number
) {
  cy.get(".all-vs-tutorial-switch").as("form").click();
  cy.get("@form")
    .find('input[type="checkbox"]')
    .should(expectedNewState ? "be.checked" : "not.be.checked");
  cy.get("ul.ClipArtEntriesList li").should("have.length", expNewNEntries);
}

////////////////////////////////////////////////////////////////////////

function helpEntrySelector(sectionIdx: number, entryIdx: number) {
  const sectionIdx1b = sectionIdx + 1;
  const entryIdx1b = entryIdx + 2; // Skip first child (<summary> elt)
  return (
    `.HelpSidebar details:nth-child(${sectionIdx1b})` +
    ` > details:nth-child(${entryIdx1b}) > summary`
  );
}

export function assertHelpEntryVisibility(
  entryPath: Array<number>,
  visibilityPredicate: "visible" | "hidden"
): void {
  // Can't just use should("be.visible") and should("not.be.visible").
  // https://github.com/cypress-io/cypress/issues/30555

  const summarySelector = helpEntrySelector(entryPath[0], entryPath[1]);
  cy.get(`${summarySelector} + div`)
    .parent()
    .as("helpEntry")
    .should("have.class", "pytch-method");

  switch (visibilityPredicate) {
    case "visible":
      cy.get("@helpEntry").should("have.attr", "open");
      break;
    case "hidden":
      cy.get("@helpEntry").should("not.have.attr", "open");
      break;
  }
}

////////////////////////////////////////////////////////////////////////

function getLearnerTaskCheckboxButton(taskIdx: number) {
  return cy
    .get(".Lesson-Chapter .LearnerTask")
    .eq(taskIdx)
    .find("button.TaskCheckboxButton");
}

function getLearnerTaskHelpButton(taskIdx: number) {
  return cy
    .get(".Lesson-Chapter .LearnerTask")
    .eq(taskIdx)
    .find("button.HelpStageButton");
}

export function assertLearnerTaskDoneState(
  learnerTaskIdx: number,
  expState: "click-when-done" | "click-to-rewind"
) {
  const expContents = (() => {
    switch (expState) {
      case "click-when-done":
        return "Click when you’ve done this";
      case "click-to-rewind":
        return "Click to rewind to this task";
      default:
        return assertNever(expState);
    }
  })();

  getLearnerTaskCheckboxButton(learnerTaskIdx).contains(expContents);
}

export function assertLearnerTaskHelpState(
  learnerTaskIdx: number,
  expState: "hint" | "show" | "hide"
) {
  const expContents = (() => {
    switch (expState) {
      case "hint":
        return "Hint";
      case "show":
        return "Show me";
      case "hide":
        return "Hide help";
      default:
        return assertNever(expState);
    }
  })();

  getLearnerTaskHelpButton(learnerTaskIdx).should("have.text", expContents);
}

export function assertLearnerTaskHelpNStages(
  learnerTaskIdx: number,
  expNStages: number
) {
  cy.get(".Lesson-Chapter .LearnerTask")
    .eq(learnerTaskIdx)
    .find("div.help-stage-content.visible")
    .should("have.length", expNStages);
}

export function assertLearnerTaskDiffShown(
  learnerTaskIdx: number,
  expViewKind: DiffViewKind
) {
  cy.get(".Lesson-Chapter .LearnerTask").eq(learnerTaskIdx).as("taskDiv");
  cy.get("@taskDiv")
    .find(`.ScriptDiffView[data-view-kind="${expViewKind}"]`)
    .should("be.visible");
  cy.get("@taskDiv")
    .find(`.ScriptDiffView:not([data-view-kind="${expViewKind}"])`)
    .should("not.be.visible");
}

////////////////////////////////////////////////////////////////////////

const kShownCcMenuSelector = '.dropdown-menu[role="menu"].show';

/** Assert that the focused element has an accessible description, via
 * a single `aria-describedby` id, with the given text. */
export function assertFocusedDescription(expText: string) {
  cy.focused()
    .invoke("attr", "aria-describedby")
    .then((descrId) => {
      cy.get(`[id="${descrId}"]`).should("have.text", expText);
    });
}

export function assertNoDropdownMenu() {
  cy.get(kShownCcMenuSelector).should("not.exist");
}

export function summonCcMenuByKbd(keyOrShortcut?: KeyOrShortcut) {
  assertNoDropdownMenu();
  realPress(keyOrShortcut ?? kShiftF10);
  cy.get(kShownCcMenuSelector).should("have.length", 1);
}

export function chooseCcMenuItem(itemIndex: number | "Home" | "End") {
  summonCcMenuByKbd();
  if (itemIndex === "Home" || itemIndex === "End") {
    realPress(itemIndex);
  } else {
    realPress("ArrowDown", itemIndex);
  }
  realPress("Enter");
}

function keyPressedOptionSelector(keyBrowserName: string): string {
  const keyLocator = keyInLayoutLocator(keyBrowserName);
  const rowChildIdx1b = keyLocator.rowIdx + 1;
  const colChildIdx1b = keyLocator.colIdx + 1;
  return (
    `ol.keyboard > li:nth-child(${rowChildIdx1b})` +
    ` ol.keyboard-row > li:nth-child(${colChildIdx1b}) button`
  );
}

////////////////////////////////////////////////////////////////////////

type FocusableAreaKind =
  | "add-project-button"
  | "project-card"
  | "project-new-name-input"
  | "selected-projects-back-button"
  | "selected-projects-delete-button"
  | "help-sidebar"
  | "help-sidebar-text"
  | "keynav-help"
  | "actor-property-tab"
  | "info-panel-tab"
  | "info-panel-disclosure-toggle"
  | "flat-code-tab"
  | "flat-code-editor"
  | "script"
  | "script-code"
  | "hat-block-option"
  | "msg-rcvd-input"
  | "hat-block-cancel-button"
  | "key-pressed-dropdown"
  | "key-pressed-option"
  | "key-pressed-cancel-button"
  | "add-script-button"
  | "add-sprite-button"
  | "add-appearance-button"
  | "add-sound-button"
  | "add-flat-asset-button"
  | "actor-card"
  | "actor-card-menu-item"
  | "appearance-card"
  | "appearance-card-menu-item"
  | "sound-card"
  | "medialib-tag"
  | "medialib-entry"
  | "medialib-filter-switch"
  | "medialib-cancel-button"
  | "flat-asset"
  | "flat-assets-tab"
  | "green-flag"
  | "coords-chooser-overlay"
  | "stage"
  | "question-answer-input"
  | "question-submit-button"
  | "stage-controls-dropdown"
  | "stage-controls-dropdown-entry"
  | "progress-node"
  | "demo-chapter-heading"
  | "tutorial-content"
  | "specimen-info"
  | "demo-info"
  | "demo-chapter-nav-prev"
  | "learner-task-done-button"
  | "learner-task-help-button"
  | "learner-task-diff-tab"
  | "activity-tab"
  | "language-chooser-option"
  | "skip-link";

export function assertFocus(
  area:
    | "help-sidebar"
    | "help-sidebar-text"
    | "actor-card-menu-item"
    | "appearance-card-menu-item"
    | "learner-task-diff-tab",
  locWithinArea: Array<number>
): void;

export function assertFocus(
  area: "activity-tab",
  locWithinArea: ActivityBarTabKey
): void;

export function assertFocus(
  area: "actor-property-tab",
  locWithinArea: ActorPropertiesTabKey
): void;

export function assertFocus(
  area: "info-panel-tab",
  locWithinArea: InfoPanelTabKey
): void;

export function assertFocus(
  area:
    | "project-card"
    | "script"
    | "script-code"
    | "medialib-tag"
    | "medialib-entry"
    | "flat-asset"
    | "hat-block-option"
    | "actor-card"
    | "appearance-card"
    | "sound-card"
    | "learner-task-done-button"
    | "learner-task-help-button"
    | "progress-node"
    | "demo-chapter-heading",
  locWithinArea: number
): void;

export function assertFocus(
  area:
    | "keynav-help"
    | "add-project-button"
    | "project-new-name-input"
    | "selected-projects-back-button"
    | "selected-projects-delete-button"
    | "info-panel-disclosure-toggle"
    | "flat-code-tab"
    | "flat-code-editor"
    | "key-pressed-cancel-button"
    | "add-script-button"
    | "add-sprite-button"
    | "add-appearance-button"
    | "add-sound-button"
    | "add-flat-asset-button"
    | "msg-rcvd-input"
    | "hat-block-cancel-button"
    | "key-pressed-dropdown"
    | "medialib-filter-switch"
    | "medialib-cancel-button"
    | "tutorial-content"
    | "specimen-info"
    | "demo-info"
    | "demo-chapter-nav-prev"
    | "green-flag"
    | "coords-chooser-overlay"
    | "stage"
    | "flat-assets-tab"
    | "question-answer-input"
    | "question-submit-button",
  locWithinArea: void
): void;

export function assertFocus(
  area:
    | "key-pressed-option"
    | "stage-controls-dropdown-entry"
    | "language-chooser-option",
  locWithinArea: string
): void;

export function assertFocus(
  area: "skip-link",
  locWithinArea: SkipLinkFocusTarget
): void;

// Slight abuse of the "locWithinArea" parameter, but does the job:
export function assertFocus(
  area: "stage-controls-dropdown",
  locWithinArea: "collapsed" | "expanded"
): void;

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function assertFocus(area: FocusableAreaKind, locWithinArea: any): void {
  const inc = (x: number) => x + 1;

  // Some descriptors cannot be handled just with a simple selector.
  // Deal with them first.

  switch (area) {
    case "learner-task-done-button": {
      const taskIdx = locWithinArea as number;
      getLearnerTaskCheckboxButton(taskIdx).should("have.focus");
      return;
    }
    case "learner-task-help-button": {
      const taskIdx = locWithinArea as number;
      getLearnerTaskHelpButton(taskIdx).should("have.focus");
      return;
    }
    case "learner-task-diff-tab": {
      const indexes = locWithinArea as Array<number>;
      if (indexes.length !== 2) {
        const idxsJson = JSON.stringify(indexes);
        throw new Error(`bad locWithinArea ${idxsJson} of "${area}"`);
      }

      const [taskIdx, kindIdx] = indexes;
      cy.get(".Lesson-Chapter .LearnerTask")
        .eq(taskIdx)
        .find("ul.DiffViewKindSelector li")
        .eq(kindIdx)
        .should("have.focus");
      return;
    }
  }

  const selector = (() => {
    switch (area) {
      case "add-project-button": {
        return ".ProjectList div.buttons button:first-child";
      }
      case "project-card": {
        const projectIdx = locWithinArea as number;
        const childIdx1b = projectIdx + 1;
        return (
          `.ProjectList ol li:nth-child(${childIdx1b})` +
          " div.ProjectCard-wrapper"
        );
      }
      case "project-new-name-input": {
        return ".RenameProjectModal .modal-body input";
      }
      case "selected-projects-back-button": {
        return ".ProjectList .buttons.some-selected .intro button";
      }
      case "selected-projects-delete-button": {
        return ".ProjectList .buttons.some-selected > button";
      }
      case "help-sidebar": {
        const idxPath = locWithinArea as Array<number>;
        switch (idxPath.length) {
          case 1: {
            const childIdx1b = idxPath[0] + 1;
            return `.HelpSidebar details:nth-child(${childIdx1b}) > summary`;
          }
          case 2: {
            return helpEntrySelector(idxPath[0], idxPath[1]);
          }
          default: {
            const pathJson = JSON.stringify(idxPath);
            throw new Error(`bad locWithinArea ${pathJson} of "help-sidebar"`);
          }
        }
      }
      case "help-sidebar-text": {
        const [sectionIdx, entryIdx] = locWithinArea as Array<number>;
        return `${helpEntrySelector(sectionIdx, entryIdx)} + div.help-text`;
      }
      case "keynav-help": {
        return ".KeyNavHelpSidebar";
      }
      case "activity-tab": {
        const tabKey = locWithinArea as ActivityBarTabKey;
        return `.activity-bar-tabs button[data-activity-bar-tab="${tabKey}"]`;
      }
      case "actor-property-tab": {
        const tabKey = locWithinArea as ActorPropertiesTabKey;
        // This might be brittle.  We depend on the data attribute that
        // React Bootstrap uses.  If this breaks annoyingly often, we
        // can add our own data attribute for testability.
        return (
          ".Junior-ActorProperties-container ul" +
          ` button[data-rr-ui-event-key="${tabKey}"]`
        );
      }
      case "info-panel-tab": {
        // See "actor-property-tab" comment.
        const tabKey = locWithinArea as InfoPanelTabKey;
        return (
          ".Junior-InfoPanel-container ul" +
          ` button[data-rr-ui-event-key="${tabKey}"]`
        );
      }
      case "info-panel-disclosure-toggle": {
        return "section.Junior-InfoPanel-container button.disclosure-button";
      }
      case "flat-code-tab": {
        return ".CodeEditor ul.nav-tabs li:first-child button";
      }
      case "flat-code-editor": {
        return ".CodeEditor textarea";
      }
      case "script": {
        const scriptIdx = locWithinArea as number;
        const childIdx1b = scriptIdx + 1;
        return (
          ".Junior-ScriptsEditor ol" +
          ` li:nth-child(${childIdx1b}) > div[role="button"]`
        );
      }
      case "script-code": {
        const scriptIdx = locWithinArea as number;
        const childIdx1b = scriptIdx + 1;
        return (
          ".Junior-ScriptsEditor ol" +
          ` li:nth-child(${childIdx1b}) > div[role="button"] textarea`
        );
      }
      case "hat-block-option": {
        const hatIdx = locWithinArea as number;
        const childIdx1b = hatIdx + 1;
        return `li.EventKindOption:nth-child(${childIdx1b})`;
      }
      case "msg-rcvd-input": {
        return (
          'li.EventKindOption[data-event-handler-kind="message-received"]' +
          " input"
        );
      }
      case "hat-block-cancel-button": {
        return ".UpsertHandlerModal .modal-footer button:first-child";
      }
      case "key-pressed-dropdown": {
        return "div.KeyEditor";
      }
      case "key-pressed-option": {
        const keyBrowserName = locWithinArea as string;
        return keyPressedOptionSelector(keyBrowserName);
      }
      case "key-pressed-cancel-button": {
        return ".KeyChoiceModal .modal-footer button:first-child";
      }
      case "add-script-button": {
        return ".Junior-CodeEditor button.AddSomethingButton-container";
      }
      case "add-sprite-button": {
        return ".Junior-ActorsList-container button.AddSomethingButton-container";
      }
      case "add-appearance-button": {
        return (
          ".Junior-AppearancesList-container" +
          " button.AddSomethingButton-container:first-child"
        );
      }
      case "add-sound-button": {
        return ".Junior-SoundsList-container button.AddSomethingButton-container";
      }
      case "add-flat-asset-button": {
        return ".AssetCardPane-container .AddSomethingButton-container:first-child";
      }
      case "actor-card": {
        const actorIdx = locWithinArea as number;
        const childIdx1b = actorIdx + 1;
        return `ol.ActorsList li:nth-child(${childIdx1b}) div.focus-group__item`;
      }
      case "actor-card-menu-item": {
        const indexes = locWithinArea as Array<number>;
        if (indexes.length !== 2)
          throw new Error(`bad array length for "${area}"`);

        const [actorChildIdx1b, itemChildIdx1b] = indexes.map(inc);
        return (
          `ol.ActorsList li:nth-child(${actorChildIdx1b})` +
          ` div.show.dropdown button.dropdown-item:nth-of-type(${itemChildIdx1b})`
        );
      }
      case "appearance-card": {
        const appearanceIdx = locWithinArea as number;
        const childIdx1b = appearanceIdx + 1;
        return (
          `.Junior-AppearancesList-container ol.Junior-AssetsList` +
          ` li:nth-child(${childIdx1b}) div.focus-group__item`
        );
      }
      case "appearance-card-menu-item": {
        const indexes = locWithinArea as Array<number>;
        if (indexes.length !== 2)
          throw new Error(`bad array length for "${area}"`);

        const [appearanceChildIdx1b, itemChildIdx1b] = indexes.map(inc);
        return (
          "ol.Junior-AssetsList.asset-kind-image" +
          ` li:nth-child(${appearanceChildIdx1b})` +
          ` div.show.dropdown button.dropdown-item:nth-of-type(${itemChildIdx1b})`
        );
      }
      case "sound-card": {
        const soundIdx = locWithinArea as number;
        const childIdx1b = soundIdx + 1;
        return (
          `.Junior-SoundsList-container ol.Junior-AssetsList` +
          ` li:nth-child(${childIdx1b}) div.focus-group__item`
        );
      }
      case "medialib-tag": {
        const tagIdx = locWithinArea as number;
        const childIdx1b = tagIdx + 1;
        return (
          `ul.ClipArtTagButtonCollection` +
          ` li:nth-child(${childIdx1b}) button`
        );
      }
      case "medialib-entry": {
        const entryIdx = locWithinArea as number;
        const childIdx1b = entryIdx + 1;
        return `ul.ClipArtEntriesList li:nth-child(${childIdx1b}).clipart-card`;
      }
      case "medialib-filter-switch": {
        return '.all-vs-tutorial-switch input[type="checkbox"]';
      }
      case "medialib-cancel-button": {
        return ".clipart-footer button:first-child";
      }
      case "flat-asset": {
        const assetIdx = locWithinArea as number;
        const childIdx1b = assetIdx + 1;
        return `.AssetCardList *:nth-child(${childIdx1b})`;
      }
      case "flat-assets-tab": {
        return ".AssetCardPane-container ul.nav-tabs li:first-child button";
      }
      case "green-flag": {
        return "button.GreenFlag";
      }
      case "coords-chooser-overlay": {
        return "div.CoordinateChooserOverlay";
      }
      case "stage": {
        return "#pytch-speech-bubbles";
      }
      case "question-answer-input": {
        return ".question-and-answer input";
      }
      case "question-submit-button": {
        return ".question-and-answer button";
      }
      case "stage-controls-dropdown": {
        const expExpandedValue =
          locWithinArea === "expanded" ? "true" : "false";
        return (
          ".StageControls .moreOptionsDropdown" +
          ` button.dropdown-toggle[aria-expanded="${expExpandedValue}"]`
        );
      }
      case "stage-controls-dropdown-entry": {
        return (
          ".StageControls .moreOptionsDropdown .dropdown-menu" +
          ` .dropdown-item[data-item-id="${locWithinArea}"]`
        );
      }
      case "progress-node": {
        const chapIdx = locWithinArea as number;
        return `.progress-node-hover-target[data-chapter-index="${chapIdx}"]`;
      }
      case "tutorial-content": {
        return ".Junior-LessonContent";
      }
      case "specimen-info": {
        // TODO: Distinguish the various (mis)uses of the
        // Junior-LessonContent class?
        return ".Junior-LessonContent";
      }
      case "skip-link": {
        return `button[data-target-key="${locWithinArea}"]`;
      }
      case "demo-info": {
        return ".demo-chapter .chapter-markdown";
      }
      case "language-chooser-option": {
        const langCode = locWithinArea as string;
        return `.LanguageChooser button[data-language-code="${langCode}"]`;
      }
      case "demo-chapter-nav-prev": {
        return ".DemoSidebar .chapter-navigation button.prev-chapter";
      }
      case "demo-chapter-heading": {
        const chapIdx = locWithinArea as number;
        const chapIdx1b = chapIdx + 1;
        return `.DemoSidebar ul.chapters-list > li:nth-child(${chapIdx1b}) button`;
      }
      default:
        return assertNever(area);
    }
  })();

  cy.get(selector).should("have.focus");
}

export function invokeFocusShortcut(key: KeyOrShortcut) {
  realPress("g");
  realPress(key);
}
