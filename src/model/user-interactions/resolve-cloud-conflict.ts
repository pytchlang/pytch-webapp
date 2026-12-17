import {Action} from "easy-peasy";
import {ProjectDto} from "../project-core";
import {
  asyncUserFlowSlice,
  AsyncUserFlowSlice,
  noModalWithVoid,
  setRunStateProp,
  VoidOutcome,
} from "./async-user-flow";
import {IPytchAppModel, PytchAppModelActions} from "..";
import {IDisplayedProjectSummary} from "../projects";
import {apiArrayBuffer, assertNever, fetchArrayBuffer} from "../../utils";
import {NavigationAbandonmentGuard} from "../../navigation-abandonment-guard";
import {cloudProjectFromId, projectDescriptor} from "../../storage/zipfile";
import {createNewProject, CreateProjectOptions} from "../../database/indexed-db";

export type ConflictResolutionStrategyKind = "not-chosen-yet" | "create-new" | "continue-local"

type ResolveCloudConflictRunArgs = {
  cloudProject: ProjectDto;
  localProject: IDisplayedProjectSummary;
};

type ResolveCloudConflictRunState = {
  cloudProject: ProjectDto;
  localProject: IDisplayedProjectSummary;
  strategyKind: ConflictResolutionStrategyKind;
};

type ResolveCloudConflictBase = AsyncUserFlowSlice<
    IPytchAppModel,
    ResolveCloudConflictRunArgs,
    ResolveCloudConflictRunState
>;

type SAction<ArgT> = Action<ResolveCloudConflictBase, ArgT>;

type ResolveCloudConflictActions = {
  setStrategyKind: SAction<string>;
};

export type ResolveCloudConflictFlow = ResolveCloudConflictBase & ResolveCloudConflictActions;

async function prepare(
    args: ResolveCloudConflictRunArgs
): Promise<ResolveCloudConflictRunState> {
  console.log("preparing conflict resolution")
  return { cloudProject: args.cloudProject, localProject: args.localProject, strategyKind: "not-chosen-yet" };
}

function isSubmittable(runState: ResolveCloudConflictRunState): boolean {
  return runState.strategyKind !== "not-chosen-yet";
}

async function attempt(
    runState: ResolveCloudConflictRunState,
    actions: PytchAppModelActions,
    navGuard: NavigationAbandonmentGuard
): Promise<VoidOutcome> {
  console.log("resolution strategy", runState.strategyKind)
  const navigationRequestQueue = actions.navigationRequestQueue;

  switch (runState.strategyKind) {
    case "continue-local":
      const linkTarget = `/ide/${runState.localProject.summary.id}`;
      console.log("navigating to local project", linkTarget);
      navigationRequestQueue.enqueue({
        path: linkTarget
      });
      break;
    case "create-new":
      console.log("creating new project");
      const url = cloudProjectFromId(runState.cloudProject.id);
      const zipData = await navGuard.throwIfAbandoned(apiArrayBuffer(url, {
        headers: {
          'Authorization': `Bearer ${localStorage.getItem("access_token")}`,
        },
      }));
      if (zipData) {
        const cloudProject = await navGuard.throwIfAbandoned(
            projectDescriptor(undefined, zipData)
        );
        console.log("project descriptor retrieved", cloudProject);

        const creationOptions: CreateProjectOptions = {
          summary: undefined,
          program: cloudProject.program,
          assets: cloudProject.assets,
        };
        console.log("creation options", creationOptions);

        const project = await navGuard.throwIfAbandoned(
            createNewProject(cloudProject.name, creationOptions)
        );
        actions.projectCollection.noteDatabaseChange();

        actions.navigationRequestQueue.enqueue({
          path: `/ide/${project.id}`,
          opts: { replace: false },
        });

        return noModalWithVoid;
      }
      break;
    case "not-chosen-yet":
      throw new Error("Should not be attempting if user has not chosen");
    default:
      return assertNever(runState.strategyKind)
  }

  return noModalWithVoid;
}

function onCompleted(
    _runState: ResolveCloudConflictRunState,
    _outcomeNub: void,
    storeActions: PytchAppModelActions
) {

  storeActions.activeProject.pulseNotableChange({
    kind: "project-published",
  });
}

export let resolveCloudConflictFlow: ResolveCloudConflictFlow = (() => {
  return asyncUserFlowSlice({
    setStrategyKind : setRunStateProp("strategyKind"),
  }, {
    prepare,
    isSubmittable,
    attempt,
    onCompleted,
  });
})();
