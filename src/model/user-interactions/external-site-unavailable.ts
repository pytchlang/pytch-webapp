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

type ExternalSiteUnavailableRunArgs = { hostname: string };

export type ExternalSiteUnavailableFlow = DisplayOnlyFlowSlice<
  IPytchAppModel,
  ExternalSiteUnavailableRunArgs
>;

export let externalSiteUnavailableFlow: ExternalSiteUnavailableFlow =
  displayOnlyFlowSlice();
