import React from "react";
import { useEffect, useRef } from "react";
import { useTranslation } from "react-i18next";
import { useStoreActions, useStoreState } from "../store";
import { StageControls } from "./StageControls";
import Stage from "./Stage";
import QuestionInputPanel from "./QuestionInputPanel";
import {
  CoordinateChooserBar,
  CoordsChooserAnnouncer,
} from "./CoordinateChooserBar";
import { EmptyProps } from "../utils";
import { SectionWithHiddenH2 } from "./SectionWithHiddenH2";
import { useStageWidthFromLayout } from "./hooks/use-stage-width-from-layout";

const ControlsOrCoordsChooser: React.FC<EmptyProps> = () => {
  const isFullScreen = useStoreState(
    (state) => state.ideLayout.fullScreenState.isFullScreen
  );
  const coordChooserState = useStoreState(
    (state) => state.ideLayout.coordsChooser.kind
  );

  if (isFullScreen) {
    return <StageControls />;
  }

  switch (coordChooserState) {
    case "idle":
      return <StageControls />;
    case "active":
    case "active-with-copied-message":
      return <CoordinateChooserBar />;
  }
};

export const StageWithControls: React.FC<EmptyProps> = () => {
  const { t } = useTranslation("ide");
  const isFullScreen = useStoreState(
    (state) => state.ideLayout.fullScreenState.isFullScreen
  );
  const { resizeFullScreen } = useStoreActions((actions) => actions.ideLayout);
  useEffect(() => {
    const handleResize = () => isFullScreen && resizeFullScreen();
    window.addEventListener("resize", handleResize);
    return () => window.removeEventListener("resize", handleResize);
  });

  const stageWidthProbeRef = useRef<HTMLDivElement>(null);
  useStageWidthFromLayout(stageWidthProbeRef, !isFullScreen);

  const sectionHeading = t("stage-with-controls.aria-label");

  return (
    <div className="StageWithControls">
      <div className="stage-width-probe" ref={stageWidthProbeRef} />
      <ControlsOrCoordsChooser />
      <CoordsChooserAnnouncer />
      <SectionWithHiddenH2
        className="stage-and-text-input"
        headingContent={sectionHeading}
      >
        <Stage />
        <QuestionInputPanel />
      </SectionWithHiddenH2>
    </div>
  );
};
