import { action, Action, generic, Generic, thunk, Thunk } from "easy-peasy";
import { fetchParsedJsonValue } from "../utils";

export type ContentFetchState<ContentT> =
  | { kind: "idle"; urlFun: () => string }
  | { kind: "pending" }
  | { kind: "succeeded"; content: ContentT }
  | { kind: "failed" };

/** Type intended to be used as a model slice representing a piece of
 * externally-fetched data, which is fetched in some "raw" form and then
 * transformed into the final "content".  An object of this type is
 * typically constructed via `externalContentSlice()`, or, for the
 * common case of JSON data, `externalJsonSlice()`.  Components will
 * typically only need to refer to the `contentFetchState` slot, and
 * call the `maybeLoadContent()` thunk via an effect, for which
 * `useActionAsEffect()` is helpful. */
export type ExternalContentSlice<ContentT> = {
  contentFetchState: Generic<ContentFetchState<ContentT>>;
  setRequestingContent: Action<ExternalContentSlice<ContentT>>;
  setContentFetchError: Action<ExternalContentSlice<ContentT>>;
  setContent: Action<ExternalContentSlice<ContentT>, ContentT>;
  maybeLoadContent: Thunk<ExternalContentSlice<ContentT>>;
  forceReloadContent: Action<ExternalContentSlice<ContentT>>;
};

function assertFetchState<
  ContentT,
  RequiredStateKindT extends ContentFetchState<ContentT>["kind"],
>(
  fetchState: ContentFetchState<ContentT>,
  requiredStateKind: RequiredStateKindT
): asserts fetchState is ContentFetchState<ContentT> & {
  kind: RequiredStateKindT;
} {
  const gotStateKind = fetchState.kind;
  if (gotStateKind !== requiredStateKind)
    throw new Error(
      `expecting state "${requiredStateKind}" but got "${gotStateKind}"`
    );
}

/** Construct a new object suitable for use as a model slice value.  The
 * resulting `maybeLoadContent()` thunk uses the given `fetchRaw()` to
 * fetch raw data from the URL returned by the given `urlFun`, and then
 * passes that raw data through the given `contentFromRaw()` conversion
 * function.  An error thrown by either `fetchRaw()` or
 * `contentFromRaw()` puts the slice into the "failed" state.
 *
 * Note that the given `urlFun()` is only invoked once the
 * `maybeLoadContent()` action is called.  This allows the function to
 * use information which is only available once the app has fully
 * booted, for instance calls to `envVarOrFail()`. */
export function externalContentSlice<RawT, ContentT>(
  urlFun: () => string,
  fetchRaw: (url: string) => Promise<RawT>,
  contentFromRaw: (raw: RawT) => ContentT
): ExternalContentSlice<ContentT> {
  const idleState = { kind: "idle", urlFun } as const;

  return {
    contentFetchState: generic(idleState),

    setRequestingContent: action((state) => {
      assertFetchState(state.contentFetchState, "idle");
      state.contentFetchState = { kind: "pending" };
    }),
    setContentFetchError: action((state) => {
      assertFetchState(state.contentFetchState, "pending");
      state.contentFetchState = { kind: "failed" };
    }),
    setContent: action((state, content) => {
      assertFetchState(state.contentFetchState, "pending");
      state.contentFetchState = { kind: "succeeded", content };
    }),

    maybeLoadContent: thunk(async (actions, _voidPayload, helpers) => {
      const state = helpers.getState();
      const fetchState = state.contentFetchState;
      if (fetchState.kind !== "idle") return;

      const url = fetchState.urlFun();
      actions.setRequestingContent();

      try {
        const raw = await fetchRaw(url);
        const content = contentFromRaw(raw);
        actions.setContent(content);
      } catch (err) {
        console.error(`error fetching content from "${url}":`, err);
        actions.setContentFetchError();
      }
    }),

    forceReloadContent: action((state) => {
      state.contentFetchState = idleState;
    }),
  };
}

/** Construct a new object suitable for use as a model slice value, for
 * content fetched as JSON from the URL returned by the given `urlFun`,
 * and then passed through the given `contentFromRawObj()` conversion
 * function.  See `externalContentSlice()` for details. */
export function externalJsonSlice<ContentT>(
  urlFun: () => string,
  contentFromRawObj: (rawObj: unknown) => ContentT
): ExternalContentSlice<ContentT> {
  return externalContentSlice(urlFun, fetchParsedJsonValue, contentFromRawObj);
}
