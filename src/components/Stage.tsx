import React, { useEffect, useRef } from "react";
import { useTranslation } from "react-i18next";
import { BrowserKeyboard } from "../skulpt-connection/browser-keyboard";
import { BrowserMouse } from "../skulpt-connection/browser-mouse";
import { IWebAppAPI, ProjectEngine } from "../skulpt-connection/drive-project";
import { useStoreActions, useStoreState } from "../store";
import { failIfNull } from "../utils";
import { VariableWatchers } from "./VariableWatchers";
import { CoordinateChooserOverlay } from "./CoordinateChooserOverlay";
import { eqDisplaySize } from "../model/ui";
import { MaybeSeizeFocus } from "./MaybeSeizeFocus";
import { stageHeight } from "../constants";

const Stage = () => {
  console.log("rendering Stage");
  const { t } = useTranslation("ide");

  // The build sequence number is provided in a data attr for use in e2e
  // tests to ensure the build has actually completed before, e.g.,
  // sending keystrokes to the project.
  const buildSeqnum = useStoreState((state) => state.activeProject.buildSeqnum);

  const displaySize = useStoreState(
    (state) => state.ideLayout.stageDisplaySize,
    eqDisplaySize
  );
  const updatePointerStagePosition = useStoreActions(
    (actions) => actions.ideLayout.updatePointerStagePosition
  );

  const {
    reset: resetQuestion,
    setQuestion,
    setPromptIsInBubble,
    maybeAcquireSubmission,
  } = useStoreActions((actions) => actions.userTextInput);

  const setVariableWatchers = useStoreActions(
    (actions) => actions.variableWatchers.setWatchers
  );

  const ensureNotFullScreen = useStoreActions(
    (actions) => actions.ideLayout.ensureNotFullScreen
  );

  // If the coords chooser is active, it should take the place of "the
  // stage" in the tab-stop order.  (In fact "the stage" here means the
  // speech-bubble div because it's on top and gets the key events.)
  const coordsChooserIsActive = useStoreState(
    (state) => state.ideLayout.coordsChooser.kind !== "idle"
  );

  const webAppAPI: IWebAppAPI = {
    clearUserQuestion: () => {
      // If the VM withdraws the live question (e.g., because the clone
      // asking it was deleted) while the user is in the answer box,
      // give focus to the stage rather than letting it fall to <body>.
      if (document.activeElement?.closest(".question-and-answer") != null)
        bubblesRef.current?.focus();
      resetQuestion();
    },
    askUserQuestion: (q) => setQuestion(q),
    setPromptIsInBubble: (isInBubble) => setPromptIsInBubble(isInBubble),
    maybeAcquireUserInputSubmission: () => maybeAcquireSubmission(),

    setVariableWatchers: (ws) => setVariableWatchers(ws),

    leaveFullScreenOnError: () => ensureNotFullScreen("error"),
  };

  const canvasRef = React.useRef<HTMLCanvasElement>(null);
  const bubblesRef = React.useRef<HTMLDivElement>(null);

  const browserKeyboardRef = useRef<BrowserKeyboard | null>(null);
  const browserMouseRef = useRef<BrowserMouse | null>(null);
  const projectEngineRef = useRef<ProjectEngine | null>(null);

  useEffect(() => {
    console.log("Stage effect: setting up keyboard/mouse/engine", buildSeqnum);

    const canvas = failIfNull(
      canvasRef.current,
      "Stage effect: canvasRef is null"
    );
    const bubblesDiv = failIfNull(
      bubblesRef.current,
      "Stage effect: bubblesRef is null"
    );

    // All these ctors also "activate" the new object.
    browserKeyboardRef.current = new BrowserKeyboard(bubblesDiv);
    browserMouseRef.current = new BrowserMouse(bubblesDiv);
    projectEngineRef.current = new ProjectEngine(canvas, bubblesDiv, webAppAPI);

    resetQuestion();

    return () => {
      console.log("Stage effect: tearing down keyboard/mouse/engine");
      browserKeyboardRef.current?.deactivate();
      browserMouseRef.current?.deactivate();
      projectEngineRef.current?.requestHalt();
    };
  });

  const sizeStyle = {
    width: `${displaySize.width}px`,
    height: `${displaySize.height}px`,
  };

  // HTML overlays (variable watchers, speech bubbles) size themselves in
  // terms of this, so they keep the same size relative to the stage.
  // The display size preserves the stage's aspect ratio (up to
  // rounding), so one scale factor is enough.
  const layersStyle = {
    "--stage-scale": displaySize.height / stageHeight,
  } as React.CSSProperties;

  return (
    <div id="pytch-stage-container" data-build-seqnum={buildSeqnum}>
      <div
        id="pytch-stage-layers"
        style={layersStyle}
        onMouseMove={(e) => {
          updatePointerStagePosition({
            canvas: canvasRef.current,
            displaySize,
            mousePosition: e,
          });
        }}
      >
        <canvas
          ref={canvasRef}
          id="pytch-canvas"
          width={displaySize.width}
          height={displaySize.height}
        />
        <VariableWatchers />
        <MaybeSeizeFocus target="stage" targetRef={bubblesRef} />
        <div
          ref={bubblesRef}
          id="pytch-speech-bubbles"
          role="application"
          aria-label={t("stage.aria-label")}
          style={sizeStyle}
          tabIndex={coordsChooserIsActive ? -1 : 0}
        />
        <CoordinateChooserOverlay />
      </div>
    </div>
  );
};

export default Stage;
