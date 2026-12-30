import { Action } from "easy-peasy";
import {ProjectDto, ProjectId } from "../project-core";
import {
  asyncUserFlowSlice,
  AsyncUserFlowSlice,
  noModalWithVoid,
  setRunStateProp,
  VoidOutcome,
} from "./async-user-flow";
import { IPytchAppModel, PytchAppModelActions } from "..";
import {handleUpdateProject} from "../cloud-storage";

type RenameProjectRunArgs = {
  projectId?: ProjectId;
  oldName: string;
  dto?: ProjectDto;
};

type RenameProjectRunState = {
  projectId?: ProjectId;
  oldName: string;
  newName: string;
  dto?: ProjectDto;
};

type RenameProjectBase = AsyncUserFlowSlice<
  IPytchAppModel,
  RenameProjectRunArgs,
  RenameProjectRunState
>;

type SAction<ArgT> = Action<RenameProjectBase, ArgT>;

type RenameProjectActions = {
  setNewName: SAction<string>;
};

export type RenameProjectFlow = RenameProjectBase & RenameProjectActions;

async function prepare(
  args: RenameProjectRunArgs
): Promise<RenameProjectRunState> {
  console.log("preparing", args);
  return { ...args, newName: args.oldName };
}

function isSubmittable(runState: RenameProjectRunState): boolean {
  return runState.newName !== "";
}

async function attempt(
  runState: RenameProjectRunState,
  actions: PytchAppModelActions
): Promise<VoidOutcome> {
  if (runState.projectId !== undefined)
  await actions.projectCollection.requestRenameProjectThenResync({
    id: runState.projectId,
    name: runState.newName,
  });

  if (runState.dto !== undefined) {
    actions.cloudUser.updateProject(
      {
        projectId: runState.dto.id,
        updateProject: {
          title: runState.newName
        }
      }
    )
  }

  return noModalWithVoid;
}

function onCompleted(
  _runState: RenameProjectRunState,
  _outcomeNub: void,
  storeActions: PytchAppModelActions
) {
  storeActions.activeProject.pulseNotableChange({
    kind: "project-renamed",
  });
}

export let renameProjectFlow: RenameProjectFlow = (() => {
  const specificSlice: RenameProjectActions = {
    setNewName: setRunStateProp("newName"),
  };
  return asyncUserFlowSlice(specificSlice, {
    prepare,
    isSubmittable,
    attempt,
    onCompleted,
  });
})();
