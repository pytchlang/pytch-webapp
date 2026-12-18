import {
  alwaysSubmittable,
  asyncUserFlowSlice,
  AsyncUserFlowSlice,
  emptyAttempt,
  idPrepare,
  DisplayOnlyFlowSlice,
  displayOnlyFlowSlice,
} from "./async-user-flow";
import { IPytchAppModel } from "..";

export interface DiffHelpSamples {
  unchanged: HTMLTableElement | null;
  deleted: HTMLTableElement | null;
  added: HTMLTableElement | null;
}

type CodeDiffHelpRunArgs = { samples: DiffHelpSamples };

export type CodeDiffHelpFlow = DisplayOnlyFlowSlice<
  IPytchAppModel,
  CodeDiffHelpRunArgs
>;

export let codeDiffHelpFlow: CodeDiffHelpFlow = displayOnlyFlowSlice();
