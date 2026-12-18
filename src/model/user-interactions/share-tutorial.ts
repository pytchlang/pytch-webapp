import { urlWithinApp } from "../../env-utils";
import { PytchProgramKind } from "../pytch-program-types";
import {
  AsyncUserFlowSlice,
  alwaysSubmittable,
  asyncUserFlowSlice,
  emptyAttempt,
  idPrepare,
  DisplayOnlyFlowSlice,
  displayOnlyFlowSlice,
} from "./async-user-flow";
import { IPytchAppModel } from "..";

export function sharingUrlFromSlug(slug: string): string {
  const baseUrl = "/suggested-tutorial";
  return sharingUrlFromUrlComponents(baseUrl, slug);
}

export function sharingUrlFromSlugForDemo(slug: string): string {
  const baseUrl = "/suggested-tutorial-demo";
  return sharingUrlFromUrlComponents(baseUrl, slug);
}

function sharingUrlFromUrlComponents(baseUrl: string, slug: string) {
  return urlWithinApp(`${baseUrl}/${slug}`);
}

type ShareTutorialRunArgs = {
  slug: string;
  displayName: string;
  programKind: PytchProgramKind;
};

export type ShareTutorialFlow = DisplayOnlyFlowSlice<
  IPytchAppModel,
  ShareTutorialRunArgs
>;

export let shareTutorialFlow: ShareTutorialFlow = displayOnlyFlowSlice();
