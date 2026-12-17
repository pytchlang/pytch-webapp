import { Action } from "easy-peasy";
import { delaySeconds, PYTCH_CYPRESS } from "../../utils";
import { saveAs } from "file-saver";
import { zipfileDataFromProject } from "../../storage/zipfile";
import { applyFormatSpecifier, FormatSpecifier } from "../compound-text-input";
import {
  asyncUserFlowSlice,
  AsyncUserFlowSlice,
  noModalWithVoid,
  setRunStateProp,
  VoidOutcome,
} from "./async-user-flow";
import { StoredProjectContent } from "../project";
import { IPytchAppModel, PytchAppModelActions } from "../../model";
import { NavigationAbandonmentGuard } from "../../navigation-abandonment-guard";
import {api, refreshAccessToken} from "../cloud-storage";
import {useStoreActions, useStoreState} from "../../store";

type CloudZipfileRunArgs = {
  project: StoredProjectContent;
};

type CloudZipfileRunState = {
  project: StoredProjectContent;
};

type CloudZipfileBase = AsyncUserFlowSlice<
  IPytchAppModel,
  CloudZipfileRunArgs,
  CloudZipfileRunState
>;

export type CloudZipfileFlow = CloudZipfileBase;

async function prepare(
  args: CloudZipfileRunArgs,
  actions: PytchAppModelActions,
  navigationGuard: NavigationAbandonmentGuard
): Promise<CloudZipfileRunState> {
  await navigationGuard.throwIfAbandoned(
    actions.activeProject.requestSyncToStorage()
  );

  // Avoid flash of the "Working" spinner.
  await navigationGuard.throwIfAbandoned(delaySeconds(1.0));

  const fileContents = await navigationGuard.throwIfAbandoned(
    zipfileDataFromProject(args.project)
  );

  return {
    project: args.project
  };
}

function isSubmittable() {
  return true;
}

async function attempt(
  runState: CloudZipfileRunState,
  actions: PytchAppModelActions,
): Promise<VoidOutcome> {
  console.log("attempting to upload cloud project")
  console.log("project-title", runState.project.name);
  const title = runState.project.name;
  console.log("program-kind", runState.project.program.kind);
  const program_kind = runState.project.program.kind;

  console.log("uploading project with cloud id", runState.project.id)
  // TODO: move logic from StageControls to here
  const fileContents = await zipfileDataFromProject(runState.project);
  console.log("file", fileContents);

  const mimeTypeOption = {type: "application/zip"};
  const zipBlob = new Blob([fileContents], mimeTypeOption);

  const formdata = new FormData();
  formdata.append("uploaded", zipBlob);

  const response = await api(`projects/${runState.project.id}/upload`, {
    method: "POST",
    headers: {
      'Authorization': `Bearer ${localStorage.getItem("access_token")}`,
    },
    body: formdata
  } as RequestInit);

  if (response) {
    const responseData = await response.json();
    console.log("saved project", responseData.data);
    const projectVersion = useStoreState(
        (state) => state.activeProject.cloudProjectVersion
    );
    // TODO: update project version in browser storage
    actions.activeProject.setCloudProjectVersion(responseData.data.version);
    console.log("updated version?", responseData.data.version, projectVersion)
    console.log("saving project locally with cloud project version", projectVersion)
    actions.activeProject.requestSyncToStorage();
    const pnc = useStoreActions(
        (state) => state.activeProject.pulseNotableChange
    )

    pnc(
        {
          kind: "project-saved-in-cloud-action-completed",
        }
    )
  } else {
    throw Error(response);
  }

  return noModalWithVoid;
}

function onCompleted(
  _runState: unknown,
  _outcomeNub: unknown,
  storeActions: PytchAppModelActions
) {
  storeActions.activeProject.pulseNotableChange({
    kind: "project-download-action-completed",
  });
}

export let uploadZipfileToCloudFlow: CloudZipfileFlow = (() => {
  console.log("upload cloud zip file flow");
  return asyncUserFlowSlice({}, {
    prepare,
    isSubmittable,
    attempt,
    onCompleted,
  });
})();
