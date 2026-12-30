import { LinkedContentRef } from "./linked-content-core";
import { PytchProgram, PytchProgramKind} from "./pytch-program-types";
import { CloudProjectId, CloudStatus, ProjectVisibility } from "./cloud-storage";

export type ProjectId = number;

export type ProjectContent<AssetT> = {
  program: PytchProgram;
  assets: Array<AssetT>;
};

export type StoredProjectData<AssetT> = ProjectContent<AssetT> & {
  id: ProjectId;
  name: string;
  linkedContentRef: LinkedContentRef;
  cloudStatus: CloudStatus;
};

type RemoteAsset = {
  urlBasename: string;
  customLocalName?: string;
};

export type RemoteAssetProjectDescriptor = ProjectContent<RemoteAsset>;

export type ProjectDto = {
  id: CloudProjectId;
  visibility: ProjectVisibility;
  program_kind: PytchProgramKind;
  created_at: string;
  updated_at: string;
  title: string;
  archived: boolean;
  version: number;
}

export type UpdateProjectDto = {
  visibility?: ProjectVisibility;
  program_kind?: PytchProgramKind;
  title?: string;
  archived?: boolean;
}


export enum PytchProgramKindEnum {
  "flat" = 0,
  "per-method" = 1
}