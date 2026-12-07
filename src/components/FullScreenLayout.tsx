import React, { KeyboardEventHandler } from "react";
import { EmptyProps } from "../utils";
import { useStoreActions, useStoreState } from "../store";
import { DivSettingWindowTitle } from "./DivSettingWindowTitle";
import { StageWithControls } from "./StageWithControls";
import { useTranslation } from "react-i18next";
import { NotableChangeToasts } from "./NotableChangeToasts";

export const FullScreenLayout: React.FC<EmptyProps> = () => {
  const { t } = useTranslation("ide");
  const projectId = useStoreState((s) => s.activeProject.project.id);
  const projectName = useStoreState((s) => s.activeProject.project.name);
  const ensureIDE = useStoreActions((a) => a.ideLayout.ensureNotFullScreen);

  const windowTitle = `Pytch: ${projectName}`;

  const enterIDEIfEscape: KeyboardEventHandler = (evt) => {
    if (evt.key === "Escape") {
      ensureIDE("user");
    }
  };

  return (
    <DivSettingWindowTitle
      className="FullScreenLayout abs-0000"
      windowTitle={windowTitle}
      data-project-id={projectId}
    >
      <main
        aria-label={t("main-fullscreen.aria-label")}
        className="abs-0000"
        onKeyDown={enterIDEIfEscape}
      >
        <h1 className="visually-hidden">{windowTitle}</h1>
        <div className="FullScreenStage">
          <NotableChangeToasts />
          <StageWithControls />
        </div>
      </main>
    </DivSettingWindowTitle>
  );
};
