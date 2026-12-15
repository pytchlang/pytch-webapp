import React, { PropsWithChildren } from "react";
import { useStoreActions, useStoreState } from "../store";
import { envVarOrFail } from "../env-utils";
import { LoadingOverlay } from "./LoadingOverlay";
import classNames from "classnames";
import { Card } from "react-bootstrap";

// TODO: Replace this temporary solution with something more integrated
// with the pytch-tutorials repo.

// Annoyingly, some tutorials call the demo screenshot "screenshot.png"
// and some "summary-screenshot.png".  We should settle on a convention,
// update the tutorials to use it, and document it.  For now, take the
// basename as another prop.
//
type TutorialMiniCardProps = PropsWithChildren<{
  title: string;
  slug: string;
  screenshotBasename: string;
  hidden: boolean;
}>;

const TutorialMiniCard: React.FC<TutorialMiniCardProps> = ({
  title,
  slug,
  screenshotBasename,
  hidden,
  children,
}) => {
  const tutorialsDataRoot = envVarOrFail("VITE_TUTORIALS_BASE");

  const maybeSlugCreating = useStoreState(
    (state) => state.tutorialCollection.maybeSlugCreating
  );
  const createDemoFromTutorial = useStoreActions(
    (actions) => actions.tutorialCollection.createDemoFromTutorial
  );

  const loadingSomeDemo = maybeSlugCreating != null;
  const loadingThisDemo = maybeSlugCreating === slug;

  const maybeLaunchDemo = loadingSomeDemo
    ? () => void 0
    : () => createDemoFromTutorial(slug);

  const cardClass = classNames(
    "TutorialMiniCard",
    loadingSomeDemo ? "disabled" : "enabled"
  );

  return (
    <Card body className={cardClass} hidden={hidden}>
      <h3>
        <button
          className="launch-demo stretched-link"
          onClick={maybeLaunchDemo}
        >
          {title}
        </button>
      </h3>
      <p className="screenshot-container">
        <img
          className="screenshot"
          src={`${tutorialsDataRoot}/${slug}/tutorial-assets/${screenshotBasename}`}
          alt=""
        />
      </p>
      <div className="description">{children}</div>
      <LoadingOverlay show={loadingThisDemo} />
    </Card>
  );
};

export default TutorialMiniCard;
