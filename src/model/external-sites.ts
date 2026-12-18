import * as z from "zod/mini";
import { fetchTextValue } from "../utils";
import {
  ContentFetchState,
  ExternalContentSlice,
  externalContentSlice,
} from "./external-json-data";

// The status file is at the root of the domain, outside the directory
// of any one release, so that all deployments on the domain (releases,
// betas) share it.  Normally it should say that no hosts are
// unavailable:
//
//   { "unavailableHosts": [] }
//
// To mark an external site as unavailable (e.g., while it is down for
// maintenance), list its hostname:
//
//   { "unavailableHosts": ["pytch.scss.tcd.ie"] }
//
// If the file is missing or malformed, or not yet fetched, all external
// sites are treated as available.  (A development server typically
// serves "index.html" for this path, which is malformed as status.)
const kExternalSitesStatusUrl = "/external-sites-status.json";

const zExternalSitesStatus = z.object({
  unavailableHosts: z.array(z.string()),
});
type ExternalSitesStatus = z.infer<typeof zExternalSitesStatus>;

const kNoHostsUnavailable: ExternalSitesStatus = { unavailableHosts: [] };

function statusFromText(text: string): ExternalSitesStatus {
  const fallbackNote = "treating all external sites as available";

  let obj: unknown;
  try {
    obj = JSON.parse(text);
  } catch (err) {
    console.warn(
      `external-sites status at "${kExternalSitesStatusUrl}"` +
        ` is not valid JSON; ${fallbackNote}:`,
      err
    );
    return kNoHostsUnavailable;
  }

  const parseResult = zExternalSitesStatus.safeParse(obj);
  if (!parseResult.success) {
    console.warn(
      `external-sites status at "${kExternalSitesStatusUrl}"` +
        ` has unexpected structure; ${fallbackNote}:`,
      parseResult.error
    );
    return kNoHostsUnavailable;
  }

  return parseResult.data;
}

export function urlIsUnavailable(
  fetchState: ContentFetchState<ExternalSitesStatus>,
  url: string
): boolean {
  if (fetchState.kind !== "succeeded") {
    return false;
  }
  const hostname = new URL(url).hostname;
  return fetchState.content.unavailableHosts.includes(hostname);
}

export type ExternalSites = ExternalContentSlice<ExternalSitesStatus>;

export const externalSites: ExternalSites = externalContentSlice(
  () => kExternalSitesStatusUrl,
  // Get any change to the status file promptly:
  (url) => fetchTextValue(url, { cache: "no-cache" }),
  statusFromText
);
