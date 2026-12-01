import React, { useEffect } from "react";
import { useTranslation } from "react-i18next";
import { NavBanner } from "./NavBanner";
import { useStoreActions, useStoreState } from "../store";
import { TutorialSummaryDisplay } from "./TutorialSummaryDisplay";
import { EmptyProps } from "../utils";
import { ContentLoadingSpinner } from "./Junior/ContentLoadingSpinner";
import { useI18nResolvedLanguage } from "./Junior/hooks";
import { ResourceLanguageSwitch } from "./ResourceLanguageSwitch";
import { displayedTutorials } from "../model/tutorial-languages";
import { ITutorialSummary } from "../model/tutorials";
import { RenderedExternalContent } from "./RenderedExternalContent";
import { useActionAsEffect } from "./hooks/use-action-as-effect";

const LoadingTutorialsPlaceholder = () => {
  const syncState = useStoreState(
    (state) => state.tutorialCollection.syncState
  );

  if (syncState === "succeeded") return null;

  return <ContentLoadingSpinner />;
};

const TutorialsLanguageSwitch: React.FC<EmptyProps> = () => {
  const languageSelector = useStoreState(
    (state) => state.tutorialCollection.languageSelector
  );
  const setLanguageSelector = useStoreActions(
    (actions) => actions.tutorialCollection.setLanguageSelector
  );

  return (
    <div className="tutorials-language-switch-container">
      <ResourceLanguageSwitch
        resourceKind="tutorials"
        languageSelector={languageSelector}
        setLanguageSelector={setLanguageSelector}
      />
    </div>
  );
};

type TutorialListContentProps = {
  content: Array<ITutorialSummary>;
};
const TutorialListContent: React.FC<TutorialListContentProps> = ({
  content,
}) => {
  const languageSelector = useStoreState(
    (state) => state.tutorialCollection.languageSelector
  );
  const uiLanguage = useI18nResolvedLanguage();
  const tutorials = displayedTutorials(content, uiLanguage, languageSelector);

  return (
    <ul className="tutorial-list">
      {tutorials.map((t) => (
        <TutorialSummaryDisplay
          key={t.slug}
          tutorial={t}
          kind="tutorial-demo-and-share"
        />
      ))}
    </ul>
  );
};

const TutorialList: React.FC<EmptyProps> = () => {
  const { t } = useTranslation("tutorials");

  useActionAsEffect(
    (actions) => actions.tutorialCollection.summaries.maybeLoadContent
  );

  const docTitle = t("list.window-title");
  useEffect(() => {
    document.title = docTitle;
  }, [docTitle]);

  const paneRef = React.useRef<HTMLDivElement>(null);
  useEffect(() => {
    paneRef.current?.focus();
  });

  return (
    <>
      <NavBanner />
      <div className="TutorialList" tabIndex={-1} ref={paneRef}>
        <h1>{t("list.title")}</h1>
        <TutorialsLanguageSwitch />
        <RenderedExternalContent
          fetchStateMapper={(state) =>
            state.tutorialCollection.summaries.contentFetchState
          }
          contentComponent={TutorialListContent}
          resourceKeySuffix="tutorial-index"
        />
      </div>
    </>
  );
};

export default TutorialList;
