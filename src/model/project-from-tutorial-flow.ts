import { NavigationAbandonmentGuard } from "../navigation-abandonment-guard";
import { assertNever, ResourceFetchError } from "../utils";
import { createAndOpenProject } from "./create-and-open-project";
import { IPytchAppModel, PytchAppModelActions } from "./index";
import {
  NewProjectOriginKind,
  ProjectCreationArgs,
  tutorialDemoCreationArgs,
  tutorialProjectCreationArgs,
} from "./tutorials";
import {
  alwaysSubmittable,
  asyncUserFlowSlice,
  AsyncUserFlowSlice,
  AttemptOutcome,
  idPrepare,
} from "./user-interactions/async-user-flow";

type CreateProjectFromTutorialRunArgs = {
  kind: NewProjectOriginKind;
  slug: string;
  displayName: string;
};

type CreateProjectFromTutorialRunState = CreateProjectFromTutorialRunArgs;

type CreateProjectFromTutorialOutcomeNub =
  | { kind: "success" }
  | { kind: "fetch-failure"; errorMessage: string };

// No actions, so no need to separate "base" type from "actions".
export type CreateProjectFromTutorialFlow = AsyncUserFlowSlice<
  IPytchAppModel,
  CreateProjectFromTutorialRunArgs,
  CreateProjectFromTutorialRunState,
  CreateProjectFromTutorialOutcomeNub
>;

function fetchCreationArgs(
  runState: CreateProjectFromTutorialRunState
): Promise<ProjectCreationArgs> {
  const { kind, slug } = runState;
  switch (kind) {
    case "tutorial":
      return tutorialProjectCreationArgs(slug, 0);
    case "demo":
      return tutorialDemoCreationArgs(slug);
    default:
      return assertNever(kind);
  }
}

async function attempt(
  runState: CreateProjectFromTutorialRunState,
  actions: PytchAppModelActions,
  navGuard: NavigationAbandonmentGuard
): Promise<AttemptOutcome<CreateProjectFromTutorialOutcomeNub>> {
  // TODO: This is annoying because we're going to request the tutorial
  // content twice.  Once now, and once when we navigate to the IDE and
  // it notices the project is linked to a tutorial.  Change the IDE
  // logic to more 'ensure we have tutorial' rather than 'fetch
  // tutorial'?

  let creationArgs: ProjectCreationArgs;
  try {
    creationArgs = await navGuard.throwIfAbandoned(fetchCreationArgs(runState));
  } catch (error) {
    if (error instanceof ResourceFetchError) {
      return {
        needsModalNotification: true,
        nub: { kind: "fetch-failure", errorMessage: error.message },
      };
    }
    throw error;
  }

  // No need for throwIfAbandoned() here; the callee uses navGuard itself.
  await createAndOpenProject(creationArgs, actions, navGuard, {
    replace: false,
  });

  return { needsModalNotification: false, nub: { kind: "success" } };
}

function onCompleted(
  runState: CreateProjectFromTutorialRunState,
  outcomeNub: CreateProjectFromTutorialOutcomeNub,
  actions: PytchAppModelActions
) {
  if (outcomeNub.kind !== "success") {
    return;
  }

  switch (runState.kind) {
    case "tutorial":
      actions.ideLayout.dismissButtonTour();
      break;
    case "demo":
      actions.ideLayout.initiateButtonTour();
      break;
    default:
      assertNever(runState.kind);
  }
}

export let createProjectFromTutorialFlow: CreateProjectFromTutorialFlow =
  asyncUserFlowSlice(
    {},
    {
      prepare: idPrepare,
      isSubmittable: alwaysSubmittable,
      attempt,
      onCompleted,
      autoSubmit: true,
    }
  );
