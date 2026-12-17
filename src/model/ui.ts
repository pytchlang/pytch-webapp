import { Action, action, computed, Computed, Thunk, thunk } from "easy-peasy";
import {
  CreateProjectFlow,
  createProjectFlow,
} from "./user-interactions/create-project";
import { AddAssetsFlow, addAssetsFlow } from "./user-interactions/add-assets";
import { FocusTarget } from "./junior/edit-state";
import { assertNever } from "../utils";
import {
  AddClipArtFlow,
  addClipArtFlow,
} from "./user-interactions/clipart-gallery-select";
import {
  renameAssetFlow,
  RenameAssetFlow,
} from "./user-interactions/rename-asset";
import {
  RenameProjectFlow,
  renameProjectFlow,
} from "./user-interactions/rename-project";
import {
  ChangeProjectVisibilityFlow,
  changeProjectVisibilityFlow,
} from "./user-interactions/change-project-visibility";
import {
  DisplayScreenshotFlow,
  displayScreenshotFlow,
} from "./user-interactions/display-screenshot";
import {
  DownloadZipfileFlow,
  downloadZipfileFlow,
} from "./user-interactions/download-zipfile";
import {
  SaveProjectAsFlow,
  saveProjectAsFlow,
} from "./user-interactions/save-project-as";
import {
  CodeDiffHelpFlow,
  codeDiffHelpFlow,
} from "./user-interactions/code-diff-help";
import {
  CropScaleImageFlow,
  cropScaleImageFlow,
} from "./user-interactions/crop-scale-image";
import {
  ShareTutorialFlow,
  shareTutorialFlow,
} from "./user-interactions/share-tutorial";
import {
  ViewCodeDiffFlow,
  viewCodeDiffFlow,
} from "./user-interactions/view-code-diff";

import {
  UploadZipfilesFlow,
  uploadZipfilesFlow,
} from "./user-interactions/upload-zipfiles";
import { IHelpSidebar, helpSidebar } from "./help-sidebar";

import {
  stageWidth,
  stageHeight,
  stageFullScreenBorderPx,
  stageHalfWidth,
  stageHalfHeight,
  canvasBorderPx,
} from "../constants";
import { coordsChooser, CoordsChooser } from "./coordinates-chooser";
import {
  deleteAssetFlow,
  DeleteAssetFlow,
} from "./user-interactions/delete-asset";
import {
  deleteProjectFlow,
  DeleteProjectFlow,
} from "./user-interactions/delete-project";
import {
  DeleteManyProjectsFlow,
  deleteManyProjectsFlow,
} from "./user-interactions/delete-many-projects";
import {
  KeyboardShortcutsHelpContent,
  keyboardShortcutsHelpContent,
} from "./keyboard-shortcuts-help";
import {
  StartTutorialAtCheckpointFlow,
  startTutorialAtCheckpointFlow,
} from "./user-interactions/start-tutorial-at-checkpoint";
import { demoSidebar, IDemoSidebar } from "./demo-sidebar";
import {
  CreateProjectFromDemoFlow,
  createProjectFromDemoFlow,
} from "./project-from-demo-flow";
import {CloudZipfileFlow, uploadZipfileToCloudFlow} from "./user-interactions/upload-cloud-project";
import {IPytchAppModel} from "./index";
import {
  CreateProjectFromCloudFlow,
  createProjectFromCloudFlow,
} from "./project-from-cloud-flow";
import {resolveCloudConflictFlow, ResolveCloudConflictFlow} from "./user-interactions/resolve-cloud-conflict";

export interface IStageDisplaySize {
  width: number;
  height: number;
}

export const eqDisplaySize = (
  ds1: IStageDisplaySize,
  ds2: IStageDisplaySize
): boolean => ds1.width === ds2.width && ds1.height === ds2.height;

const buttonTourProgressStages = ["green-flag"] as const;
type ButtonTourStage = (typeof buttonTourProgressStages)[number];

type FullScreenStateIsFullScreen = {
  isFullScreen: true;
  stageWidthInIDE: number;
  stageHeightInIDE: number;
};
type FullScreenState = { isFullScreen: false } | FullScreenStateIsFullScreen;

/** Why we are entering the IDE layout, which determines where focus
 * should go afterwards. */
export type EnterIDEReason = "user" | "error" | "navigation";

const focusTargetOnEnteringIDE = (
  reason: EnterIDEReason
): FocusTarget | null => {
  switch (reason) {
    case "user":
      return "enter-full-screen-button";
    case "error":
      return "error-report";
    case "navigation":
      return null;
    default:
      return assertNever(reason);
  }
};

type UpdatePointerOverStageArgs = {
  canvas: HTMLCanvasElement | null;
  displaySize: IStageDisplaySize;
  mousePosition: { clientX: number; clientY: number };
};

// "Slice Action".
type SAction<PayloadT = void> = Action<IIDELayout, PayloadT>;

// "Slice Thunk".
type SThunk<PayloadT, ReturnT = void> = Thunk<
  IIDELayout,
  PayloadT,
  unknown,
  IPytchAppModel,
  ReturnT
>;

export interface IIDELayout {
  fullScreenState: FullScreenState;
  coordsChooser: CoordsChooser;
  stageDisplaySize: IStageDisplaySize;
  buttonTourProgressIndex: number;
  buttonTourProgressStage: Computed<IIDELayout, ButtonTourStage | null>;
  helpSidebar: IHelpSidebar;
  demoSidebar: IDemoSidebar;
  keyboardShortcutsHelpContent: KeyboardShortcutsHelpContent;
  _setIsFullScreen: SAction<boolean>;
  setIsFullScreen: SThunk<boolean>;
  ensureNotFullScreen: SThunk<EnterIDEReason>;
  resizeFullScreen: SAction;
  updatePointerStagePosition: SThunk<UpdatePointerOverStageArgs>;
  setStageDisplayWidth: SAction<number>;
  setStageDisplayHeight: SAction<number>;
  dismissButtonTour: SAction;
  initiateButtonTour: SAction;
  maybeAdvanceTour: SAction<ButtonTourStage>;
}

export const fullScreenStageDisplaySize = (controlsHeight = 36) => {
  const { clientWidth, clientHeight } = document.documentElement;
  const maxStageWidth = clientWidth - 2 * stageFullScreenBorderPx;

  // The "8" is the margin between controls and stage; ideally this
  // would be fetched from somewhere, as would the default value of the
  // "controlsHeight" arg.
  const maxStageHeight =
    clientHeight - controlsHeight - 8 - 2 * stageFullScreenBorderPx;

  const stretchWidth = maxStageWidth / stageWidth;
  const stretchHeight = maxStageHeight / stageHeight;

  if (stretchWidth > stretchHeight) {
    const clampedStageWidth = Math.round(stageWidth * stretchHeight);
    return {
      width: clampedStageWidth,
      height: maxStageHeight,
    };
  } else {
    const clampedStageHeight = Math.round(stageHeight * stretchWidth);
    return {
      width: maxStageWidth,
      height: clampedStageHeight,
    };
  }
};

export const ideLayout: IIDELayout = {
  fullScreenState: { isFullScreen: false },
  coordsChooser,
  _setIsFullScreen: action((state, isFullScreen) => {
    if (isFullScreen === state.fullScreenState.isFullScreen) {
      console.warn(`trying to set isFullScreen ${isFullScreen} but is already`);
      return;
    }

    if (isFullScreen) {
      const stageSizeIDE = state.stageDisplaySize;
      state.stageDisplaySize = fullScreenStageDisplaySize();
      state.fullScreenState = {
        isFullScreen: true,
        stageWidthInIDE: stageSizeIDE.width,
        stageHeightInIDE: stageSizeIDE.height,
      };
    } else {
      // Switching to non-full-screen; must currently be in full-screen;
      // state.fullScreenInfo type must be FullScreenInfoFullScreen:
      const info = state.fullScreenState as FullScreenStateIsFullScreen;

      state.stageDisplaySize = {
        width: info.stageWidthInIDE,
        height: info.stageHeightInIDE,
      };
      state.fullScreenState = { isFullScreen: false };
    }
  }),
  setIsFullScreen: thunk((actions, isFullScreen, helpers) => {
    const currentIsFullScreen = helpers.getState().fullScreenState.isFullScreen;

    actions._setIsFullScreen(isFullScreen);

    if (isFullScreen !== currentIsFullScreen) {
      const storeActions = helpers.getStoreActions();
      storeActions.activeProject.pulseNotableChange({
        kind: "full-screen-status-changed",
        newStatus: isFullScreen ? "full-screen" : "ide",
      });

      if (isFullScreen) {
        storeActions.jrEditState.requestFocus("stage");
      }
    }

    // If we're moving from full-screen to non-full-screen, the
    // coords-chooser should be idle anyway, but no harm to set it in
    // this case.
    actions.coordsChooser.setStateKind("idle");
  }),
  ensureNotFullScreen: thunk((actions, reason, helpers) => {
    if (helpers.getState().fullScreenState.isFullScreen) {
      actions.setIsFullScreen(false);

      const focusTarget = focusTargetOnEnteringIDE(reason);
      if (focusTarget != null) {
        helpers.getStoreActions().jrEditState.requestFocus(focusTarget);
      }
    }
  }),
  resizeFullScreen: action((state) => {
    state.stageDisplaySize = fullScreenStageDisplaySize();
  }),

  updatePointerStagePosition: thunk(
    (actions, { canvas, displaySize, mousePosition }, helpers) => {
      // The pointer position only matters to the coords-chooser.
      if (canvas == null || helpers.getState().coordsChooser.kind === "idle") {
        return;
      }

      const rect = canvas.getBoundingClientRect();
      const stageLeft = rect.left + canvasBorderPx;
      const stageTop = rect.top + canvasBorderPx;

      const rawStageX =
        (stageWidth * (mousePosition.clientX - stageLeft)) / displaySize.width -
        stageHalfWidth;

      // Negate to convert from browser coord system of "down is
      // positive Y" to Scratch-like mathematical coord system of
      // "up is positive Y":
      const rawStageY =
        stageHalfHeight -
        (stageHeight * (mousePosition.clientY - stageTop)) / displaySize.height;

      // Present integers to the user:
      const stageX = Math.round(rawStageX);
      const stageY = Math.round(rawStageY);

      // If the pointer is off the stage (e.g., over its border), leave
      // the chosen position where it was.
      if (
        stageX >= -stageHalfWidth &&
        stageX <= stageHalfWidth &&
        stageY >= -stageHalfHeight &&
        stageY <= stageHalfHeight
      ) {
        actions.coordsChooser.setChosenPosition({ stageX, stageY });
      }
    }
  ),

  stageDisplaySize: { width: stageWidth, height: stageHeight },
  setStageDisplayWidth: action((state, width) => {
    const height = Math.round(stageHeight * (width / stageWidth));
    state.stageDisplaySize = { width, height };
  }),
  setStageDisplayHeight: action((state, height) => {
    const width = Math.round(stageWidth * (height / stageHeight));
    state.stageDisplaySize = { width, height };
  }),

  buttonTourProgressIndex: -1,
  buttonTourProgressStage: computed((state) => {
    const index = state.buttonTourProgressIndex;
    return index === -1 ? null : buttonTourProgressStages[index];
  }),
  dismissButtonTour: action((state) => {
    state.buttonTourProgressIndex = -1;
  }),
  initiateButtonTour: action((state) => {
    state.buttonTourProgressIndex = 0;
  }),
  maybeAdvanceTour: action((state, stageCompleted) => {
    if (state.buttonTourProgressStage === stageCompleted) {
      state.buttonTourProgressIndex += 1;
      if (state.buttonTourProgressIndex === buttonTourProgressStages.length) {
        state.buttonTourProgressIndex = -1;
      }
    }
  }),

  helpSidebar,
  demoSidebar,
  keyboardShortcutsHelpContent,
};

export interface IUserConfirmations {
  deleteAssetFlow: DeleteAssetFlow;
  deleteProjectFlow: DeleteProjectFlow;
  deleteManyProjectsFlow: DeleteManyProjectsFlow;

  createProjectFlow: CreateProjectFlow;
  createProjectFromDemoFlow: CreateProjectFromDemoFlow;
  createProjectFromCloudFlow: CreateProjectFromCloudFlow;
  startTutorialAtCheckpointFlow: StartTutorialAtCheckpointFlow;
  addAssetsFlow: AddAssetsFlow;
  addClipArtFlow: AddClipArtFlow;
  renameAssetFlow: RenameAssetFlow;
  renameProjectFlow: RenameProjectFlow;
  changeProjectVisibilityFlow: ChangeProjectVisibilityFlow;
  displayScreenshotFlow: DisplayScreenshotFlow;
  saveProjectAsFlow: SaveProjectAsFlow;
  uploadZipfilesFlow: UploadZipfilesFlow;
  codeDiffHelpFlow: CodeDiffHelpFlow;
  cropScaleImageFlow: CropScaleImageFlow;
  shareTutorialFlow: ShareTutorialFlow;

  downloadZipfileFlow: DownloadZipfileFlow;

  viewCodeDiffFlow: ViewCodeDiffFlow;

  uploadZipfileToCloudFlow: CloudZipfileFlow;
  resolveCloudConflictFlow: ResolveCloudConflictFlow;

}

// TODO: Better name than 'confirmations'.
//
export const userConfirmations: IUserConfirmations = {
  deleteAssetFlow,
  deleteProjectFlow,
  deleteManyProjectsFlow,

  createProjectFlow,
  createProjectFromDemoFlow,
  createProjectFromCloudFlow,
  startTutorialAtCheckpointFlow,
  addAssetsFlow,
  addClipArtFlow,
  renameAssetFlow,
  renameProjectFlow,
  changeProjectVisibilityFlow,
  displayScreenshotFlow,
  saveProjectAsFlow,
  uploadZipfilesFlow,
  codeDiffHelpFlow,
  cropScaleImageFlow,
  shareTutorialFlow,

  downloadZipfileFlow,

  viewCodeDiffFlow,

  uploadZipfileToCloudFlow,
  resolveCloudConflictFlow,
};

export interface IPlainTextPane {
  text: string;
  append: Action<IPlainTextPane, string>;
  appendTimestamped: Action<IPlainTextPane, string>;
  clear: Action<IPlainTextPane>;
}

const makeTextPane = (): IPlainTextPane => ({
  text: "",
  append: action((state, chunk) => {
    state.text += chunk;
  }),
  appendTimestamped: action((state, lineContent) => {
    const now = new Date(Date.now());
    state.text += `${now.toISOString()} : ${lineContent}\n`;
  }),
  clear: action((state) => {
    state.text = "";
  }),
});

export const standardOutputPane = makeTextPane();

// TODO: Does this interface belong somewhere else?
export interface IErrorReport {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  pytchError: any;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  errorContext: any;
}

export interface IErrorReportList {
  errors: Array<IErrorReport>;
  append: Action<IErrorReportList, IErrorReport>;
  clear: Action<IErrorReportList>;
}

export const errorReportList: IErrorReportList = {
  errors: [],
  append: action((state, errorReport) => {
    console.log("appending error", errorReport);
    state.errors.push(errorReport);
  }),
  clear: action((state) => {
    state.errors.splice(0);
  }),
};
