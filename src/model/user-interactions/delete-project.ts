import { IPytchAppModel, PytchAppModelActions } from "..";
import {ProjectDto, ProjectId } from "../project-core";
import {
  AsyncUserFlowSlice,
  VoidOutcome,
  alwaysSubmittable,
  asyncUserFlowSlice,
  idPrepare,
  noModalWithVoid, setRunStateProp,
} from "./async-user-flow";
import {Action} from "easy-peasy";
import {handleDeleteProject} from "../cloud-storage";

type DeleteProjectRunArgs = {
  id: ProjectId;
  name: string;
  dto: ProjectDto | undefined;
};

type SAction<ArgT> = Action<DeleteProjectBase, ArgT>;

type DeleteProjectActions = {
  setDeleteCloudProject: SAction<boolean>;
};

type DeleteProjectRunState =
{
  id: ProjectId;
  name: string;
  dto: ProjectDto | undefined;
  deleteCloudProject: boolean;
};

export type DeleteProjectBase = AsyncUserFlowSlice<
  IPytchAppModel,
  DeleteProjectRunArgs,
  DeleteProjectRunState
>;

export type DeleteProjectFlow = DeleteProjectBase & DeleteProjectActions;

async function prepare(
    args: DeleteProjectRunArgs
): Promise<DeleteProjectRunState> {
  return { ...args, deleteCloudProject: true };
}

async function attempt(
  runState: DeleteProjectRunState,
  actions: PytchAppModelActions
): Promise<VoidOutcome> {
  await actions.projectCollection.requestDeleteManyProjectsThenResync([
    runState.id,
  ]);

  if (runState.deleteCloudProject && runState.dto) {
    actions.cloudUser.deleteProject(runState.dto)
  }

  return noModalWithVoid;
}

function onCompleted(
  _runState: DeleteProjectRunState,
  _outcomeNub: void,
  storeActions: PytchAppModelActions
) {
  storeActions.activeProject.pulseNotableChange({
    kind: "projects-deleted",
    nDeleted: 1,
  });
}

export let deleteProjectFlow: DeleteProjectFlow = (() => {

  return asyncUserFlowSlice(
      {
        setDeleteCloudProject: setRunStateProp("deleteCloudProject"),
      },
    {
      prepare,
      isSubmittable: alwaysSubmittable,
      attempt,
      onCompleted,
    }
  );
})();
