import React, { PropsWithChildren } from "react";
import { useRunFlow } from "../model";
import { envVarOrFail } from "../env-utils";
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

  const runCreateProject = useRunFlow((f) => f.createProjectFromTutorialFlow);

  const launchDemo = () =>
    runCreateProject({ kind: "demo", slug, displayName: title });

  return (
    <Card body className="TutorialMiniCard" hidden={hidden}>
      <h3>
        <button className="launch-demo stretched-link" onClick={launchDemo}>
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
    </Card>
  );
};

export default TutorialMiniCard;
