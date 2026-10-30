import { LinkedContentRef } from "./linked-content-core";
import { PytchProgram, PytchProgramKind} from "./pytch-program-types";

export type ProjectId = number;
export type CloudProjectId = string;

export type ProjectContent<AssetT> = {
  program: PytchProgram;
  assets: Array<AssetT>;
};

export type StoredProjectData<AssetT> = ProjectContent<AssetT> & {
  id: ProjectId;
  name: string;
  linkedContentRef: LinkedContentRef;
  cloudProjectId: string;
};

type RemoteAsset = {
  urlBasename: string;
  customLocalName?: string;
};

export type RemoteAssetProjectDescriptor = ProjectContent<RemoteAsset>;

export class ProjectDto {
  id: string;
  status: number;
  program_kind: PytchProgramKind;
  created_at: string;
  updated_at: string;
  archived: boolean;
}
