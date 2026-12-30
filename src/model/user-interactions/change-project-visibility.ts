import {Action} from "easy-peasy";
import {
  asyncUserFlowSlice,
  AsyncUserFlowSlice,
  noModalWithVoid,
  setRunStateProp,
  VoidOutcome,
} from "./async-user-flow";
import {IPytchAppModel, PytchAppModelActions} from "..";
import {api, CloudProjectId, ProjectVisibility} from "../cloud-storage";

type ChangeProjectVisibilityRunArgs = {
  cloudProjectId: CloudProjectId;
  projectName: string;
  oldCloudProjectVisibility: ProjectVisibility;
};

type ChangeProjectVisibilityRunState = {
  cloudProjectId: CloudProjectId;
  projectName: string;
  cloudProjectVisibility: ProjectVisibility;
  oldCloudProjectVisibility: ProjectVisibility;
};

type ChangeProjectVisibilityBase = AsyncUserFlowSlice<
  IPytchAppModel,
  ChangeProjectVisibilityRunArgs,
  ChangeProjectVisibilityRunState
>;

type SAction<ArgT> = Action<ChangeProjectVisibilityBase, ArgT>;

type ChangeProjectVisibilityActions = {
  setNewCloudProjectVisibility: SAction<ProjectVisibility>;
};

export type ChangeProjectVisibilityFlow = ChangeProjectVisibilityBase & ChangeProjectVisibilityActions;

async function prepare(
  args: ChangeProjectVisibilityRunArgs
): Promise<ChangeProjectVisibilityRunState> {
  console.log("preparing publish")
  return { ...args, cloudProjectId: args.cloudProjectId, cloudProjectVisibility: args.oldCloudProjectVisibility, oldCloudProjectVisibility: args.oldCloudProjectVisibility };
}

function isSubmittable(runState: ChangeProjectVisibilityRunState): boolean {
  return runState.cloudProjectId !== "" && runState.cloudProjectVisibility !== runState.oldCloudProjectVisibility;
}

async function attempt(
  runState: ChangeProjectVisibilityRunState,
  actions: PytchAppModelActions
): Promise<VoidOutcome> {
  // await actions.projectCollection.requestChangeProjectVisibilityThenResync({
  //   id: runState.projectId,
  //   name: runState.newName,
  // });
  const body = JSON.stringify({
    visibility: runState.cloudProjectVisibility
  })

  console.log(`updating visiblity of project with cloud id ${runState.cloudProjectId} to ${runState.cloudProjectVisibility}`)
  api(`projects/${runState.cloudProjectId}`, {
    method: "PUT",
    headers: {
      "Content-Type": "application/json"
    },
    body: body
  })



  return noModalWithVoid;
}

function onCompleted(
  _runState: ChangeProjectVisibilityRunState,
  _outcomeNub: void,
  storeActions: PytchAppModelActions
) {
  storeActions.activeProject.pulseNotableChange({
    kind: "project-published",
  });
}

export let changeProjectVisibilityFlow: ChangeProjectVisibilityFlow = (() => {
  return asyncUserFlowSlice({
    setNewCloudProjectVisibility : setRunStateProp("cloudProjectVisibility"),
  }, {
    prepare,
    isSubmittable,
    attempt,
    onCompleted,
  });
})();
