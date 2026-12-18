import {
  alwaysSubmittable,
  asyncUserFlowSlice,
  AsyncUserFlowSlice,
  emptyAttempt,
  idPrepare,
} from "./async-user-flow";
import { IPytchAppModel } from "..";

type ExternalSiteUnavailableRunArgs = { hostname: string };

type ExternalSiteUnavailableRunState = ExternalSiteUnavailableRunArgs;

type ExternalSiteUnavailableBase = AsyncUserFlowSlice<
  IPytchAppModel,
  ExternalSiteUnavailableRunArgs,
  ExternalSiteUnavailableRunState
>;

type ExternalSiteUnavailableActions = object;

export type ExternalSiteUnavailableFlow = ExternalSiteUnavailableBase &
  ExternalSiteUnavailableActions;

export let externalSiteUnavailableFlow: ExternalSiteUnavailableFlow = (() => {
  return asyncUserFlowSlice(
    {},
    {
      prepare: idPrepare,
      isSubmittable: alwaysSubmittable,
      attempt: emptyAttempt,
    }
  );
})();
