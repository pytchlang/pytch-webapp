import { action, Action, ActionCreator, State, ThunkCreator } from "easy-peasy";
import React, { PropsWithChildren } from "react";
import { guessedMimeType } from "./storage/guessed-mime-type";

export type EmptyProps = Record<string, never>;
export type OnlyChildrenProps = PropsWithChildren<object>;

export const delaySeconds = (seconds: number, forceRealDelay = false) => {
  const mGatedDelay = PYTCH_CYPRESS()["liveGatedDelay"];
  if (mGatedDelay != null) {
    return mGatedDelay.delayPromise;
  }

  const useZeroDelay = PYTCH_CYPRESS()["instantDelays"] && !forceRealDelay;
  const timeoutMs = useZeroDelay ? 0 : 1000.0 * seconds;
  return new Promise((r) => setTimeout(r, timeoutMs));
};

export const ancestorHavingClass = (elt: HTMLElement, className: string) => {
  while (!elt.classList.contains(className)) {
    const parent = failIfNull(
      elt.parentElement,
      `no parent while looking for ${className}`
    );
    elt = parent;
  }
  return elt;
};

// To allow testing to hook into various aspects of behaviour:
const PYTCH_CYPRESS_default = {
  instantDelays: false,
};

export const PYTCH_CYPRESS = () => {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const GLOBALS = globalThis as any;
  if (GLOBALS["PYTCH_CYPRESS"] == null)
    GLOBALS["PYTCH_CYPRESS"] = PYTCH_CYPRESS_default;
  return GLOBALS["PYTCH_CYPRESS"];
};

/** Load a script from the given `src`, by appending a `<script>`
 * element as a child of the given `containerElt`.  Returns a promise
 * which resolves when the script's `onload` event fires. */
export const loadScript = (
  containerElt: HTMLElement,
  src: string
): Promise<void> =>
  new Promise(function (resolve, reject) {
    const scriptElt = document.createElement("script");
    containerElt.appendChild(scriptElt);

    scriptElt.type = "text/javascript";
    scriptElt.async = true;

    scriptElt.onerror = (err) => {
      reject(err);
    };

    scriptElt.onload = () => {
      resolve();
    };

    scriptElt.src = src;
  });

export async function copyTextToClipboard(text: string) {
  try {
    await navigator.clipboard.writeText(text);
  } catch (err) {
    console.log(
      "Could not copy to clipboard",
      "(an error is expected if running under Cypress):",
      err
    );
  }
  PYTCH_CYPRESS()["latestTextCopied"] = text;
}

export const failIfNull = function <T>(
  maybeX: T | null | undefined,
  errorIfNull: string
): T {
  if (maybeX == null) throw Error(errorIfNull);
  return maybeX;
};

// For exhaustiveness checking, as per TypeScript Handbook.
export const assertNever = (x: never): never => {
  throw Error(`should not be here; got ${JSON.stringify(x)}`);
};

export function propSetterAction<
  ModelT extends object,
  PropNameT extends keyof State<ModelT>,
>(propName: PropNameT): Action<ModelT, State<ModelT>[PropNameT]> {
  return action((s, val) => {
    s[propName] = val;
  });
}

export const submitOnEnterKeyFun =
  (submitFun: () => void, isEnabled: boolean): React.KeyboardEventHandler =>
  (evt) => {
    if (evt.key === "Enter") {
      evt.preventDefault();
      if (isEnabled) {
        submitFun();
      }
    }
  };

interface WithStringValue {
  value: string;
}

export function onChangeFun<EltType extends HTMLElement & WithStringValue>(
  setFun: ActionCreator<string> | ThunkCreator<string>
) {
  return (e: React.ChangeEvent<EltType>) => setFun(e.target.value);
}

export function focusOrBlurElementFun(
  isActive: boolean,
  isInteractable: boolean
): (elt: HTMLElement | null) => void {
  if (!isActive) return (_elt) => {};
  return isInteractable ? (elt) => elt?.focus() : (elt) => elt?.blur();
}

const readArrayBuffer = (file: File): Promise<ArrayBuffer> => {
  return new Promise((resolve, reject) => {
    const fr = new FileReader();
    fr.onerror = reject;
    fr.onload = () => resolve(fr.result as ArrayBuffer);
    fr.readAsArrayBuffer(file);
  });
};

// Convert (eg) ProgressUpdate error for unreadable file into something
// a bit more human-friendly:
export const simpleReadArrayBuffer = async (file: File) => {
  try {
    return await readArrayBuffer(file);
  } catch {
    throw new Error("problem reading file");
  }
};

////////////////////////////////////////////////////////////////////////

export type ValueCell<ValueT> = {
  get: () => ValueT;
  set: (value: ValueT) => void;
};

export function valueCell<ValueT>(initialValue: ValueT): ValueCell<ValueT> {
  let _value: ValueT = initialValue;
  return {
    get() {
      return _value;
    },
    set(value: ValueT) {
      _value = value;
    },
  };
}

////////////////////////////////////////////////////////////////////////

type PromiseAndResolve<ResultT> = {
  promise: Promise<ResultT>;
  resolve: (result: ResultT) => void;
};

export function promiseAndResolve<
  ResultT = void,
>(): PromiseAndResolve<ResultT> {
  let resolve: (result: ResultT) => void = () => void 0;
  const promise = new Promise<ResultT>((innerResolve) => {
    resolve = innerResolve;
  });
  return { promise, resolve };
}

////////////////////////////////////////////////////////////////////////

const _octetStringOfU8: Array<string> = (() => {
  const strings = [];
  for (let i = 0; i <= 0xff; ++i) strings.push(i.toString(16).padStart(2, "0"));
  return strings;
})();

const _hexOfBuffer = (data: ArrayBuffer): string => {
  const u8s = new Uint8Array(data);
  const octetStrings = new Array(u8s.length);
  for (let i = 0; i !== u8s.length; ++i)
    octetStrings[i] = _octetStringOfU8[u8s[i]];
  return octetStrings.join("");
};

const _utf8OfString = (str: string): ArrayBuffer =>
  new TextEncoder().encode(str.normalize()).buffer;

export async function hexSHA256(data: ArrayBuffer): Promise<string>;
export async function hexSHA256(data: string): Promise<string>;

export async function hexSHA256(data: ArrayBuffer | string): Promise<string> {
  const dataArray = typeof data === "string" ? _utf8OfString(data) : data;
  const hash = await globalThis.crypto.subtle.digest("SHA-256", dataArray);
  return _hexOfBuffer(hash);
}

export async function fetchText(...args: Parameters<typeof fetch>) {
  const rawResp = await fetch(...args);
  const text = await rawResp.text();
  return text;
}

export async function fetchArrayBuffer(...args: Parameters<typeof fetch>) {
  const rawResp = await fetch(...args);
  const data = await rawResp.arrayBuffer();
  return data;
}

/** Error thrown when a resource could not be fetched, e.g., because the
 * device is offline or the resource was not found. */
export class ResourceFetchError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "ResourceFetchError";
  }
}

/** Fetch the resource at `url` and return its content as extracted by
 * `contentFromResponse()`.  Throw a `ResourceFetchError` if the request
 * fails, the response's status is not "ok", or
 * `contentFromResponse()` fails.
 *
 * To keep that error meaning "could not get the content",
 * `contentFromResponse()` should do no more than read the response's
 * body.  Callers should do any interpretation of it separately. */
async function fetchResource<ContentT>(
  url: string,
  contentFromResponse: (response: Response) => Promise<ContentT>
): Promise<ContentT> {
  try {
    const response = await fetch(url);
    if (!response.ok) {
      throw new Error(`HTTP ${response.status} ${response.statusText}`.trim());
    }
    return await contentFromResponse(response);
  } catch (err) {
    throw new ResourceFetchError(
      `failed to fetch "${url}": ${(err as Error).message}`
    );
  }
}

/** Fetch the given resource, throwing an error (which describes the
 * URL and HTTP status) if the response's status is not "ok". */
async function fetchOkResponse(...args: Parameters<typeof fetch>) {
  const response = await fetch(...args);
  if (!response.ok) {
    const status = `${response.status} ${response.statusText}`.trim();
    throw new Error(`failed to fetch "${response.url}": HTTP ${status}`);
  }
  return response;
}

export async function fetchTextValue(...args: Parameters<typeof fetch>) {
  const response = await fetchOkResponse(...args);
  const value = await response.text();
  return value;
}

export async function fetchParsedJsonValue(...args: Parameters<typeof fetch>) {
  const response = await fetchOkResponse(...args);
  const value = await response.json();
  return value;
}

export type MimeTypedArrayBuffer = {
  mimeType: string;
  data: ArrayBuffer;
};

export async function fetchMimeTypedArrayBuffer(
  ...args: Parameters<typeof fetch>
): Promise<MimeTypedArrayBuffer> {
  const rawResp = await fetch(...args);
  const mimeType = guessedMimeType(rawResp);
  const data = await rawResp.arrayBuffer();
  return { mimeType, data };
}

////////////////////////////////////////////////////////////////////////

export function parsedHtmlBody(
  htmlText: string,
  sourceLabel: string
): HTMLBodyElement {
  const parser = new DOMParser();
  const doc = parser.parseFromString(htmlText, "text/html");
  const body = failIfNull(
    doc.documentElement.querySelector("body"),
    `could not parse HTML body from "${sourceLabel}"`
  );
  return body;
}

/** Text (and its `lang` attribute value, if known) telling a
 * screen-reader user that a link opens in a new tab. */
export type OpensInNewTabHint = { text: string; lang: string | undefined };

export const kOpensInNewTabHintClass = "opens-in-new-tab-hint";

/** Set every `<a>` element within `root` to open in a new tab, so
 * that following a link in rendered content (a demo, or a tutorial)
 * does not navigate away from the app and lose the user's place.
 *
 * Also give each such link a visually-hidden `hint` saying so.  Safe to
 * call repeatedly on the same `root`: an existing hint is updated (in
 * case the UI language has changed) rather than another added. */
export function makeLinksOpenInNewTab(
  root: ParentNode,
  hint: OpensInNewTabHint
) {
  root.querySelectorAll("a").forEach((anchorElt) => {
    anchorElt.setAttribute("target", "_blank");

    let hintElt = anchorElt.querySelector(
      `:scope > .${kOpensInNewTabHintClass}`
    );
    if (hintElt == null) {
      hintElt = document.createElement("span");
      hintElt.classList.add("visually-hidden", kOpensInNewTabHintClass);
      anchorElt.appendChild(hintElt);
    }

    // Leading space to separate the hint from the link's own text in
    // its accessible name.
    hintElt.textContent = ` ${hint.text}`;
    if (hint.lang != null) hintElt.setAttribute("lang", hint.lang);
    else hintElt.removeAttribute("lang");
  });
}

/** Return the tag name, e.g., `"h4"`, of the heading `levelShift`
 * levels below an H`level` heading, capped at `h6`. */
export function shiftedHeadingTagName(
  level: number,
  levelShift: number
): string {
  return `h${Math.min(6, level + levelShift)}`;
}

/** Return a deep copy of `elt`, with each heading element (`h1`–`h6`),
 * including `elt` itself, replaced by one `levelShift` levels lower,
 * keeping its attributes and content.  Levels are capped at `h6`.
 *
 * Content such as a tutorial is written as if it were a page of its
 * own, but the app shows it nested under headings of its own, so its
 * headings need moving down. */
export function withHeadingLevelsShifted(
  elt: HTMLElement,
  levelShift: number
): HTMLElement {
  const shiftedTagName = (tagName: string) => {
    const match = /^H([1-6])$/i.exec(tagName);
    if (match == null) {
      return null;
    }
    return shiftedHeadingTagName(parseInt(match[1]), levelShift);
  };

  const shiftedCopy = (srcElt: Element): Element => {
    const newTagName = shiftedTagName(srcElt.tagName);
    let dstElt: Element;
    if (newTagName == null) {
      dstElt = srcElt.cloneNode(false) as Element;
    } else {
      dstElt = document.createElement(newTagName);
      for (const attr of Array.from(srcElt.attributes)) {
        dstElt.setAttribute(attr.name, attr.value);
      }
    }

    srcElt.childNodes.forEach((node) => {
      dstElt.appendChild(
        node.nodeType === Node.ELEMENT_NODE
          ? shiftedCopy(node as Element)
          : node.cloneNode(true)
      );
    });

    return dstElt;
  };

  return shiftedCopy(elt) as HTMLElement;
}

////////////////////////////////////////////////////////////////////////

export function isDivOfClass(
  node: ChildNode,
  requiredClass: string
): node is HTMLDivElement {
  return (
    node instanceof HTMLDivElement && node.classList.contains(requiredClass)
  );
}

export function ensureDivOfClass(node: ChildNode, requiredClass: string) {
  if (!isDivOfClass(node, requiredClass)) {
    throw new Error(`expecting DIV of class "${requiredClass}"`);
  }
  return node;
}

////////////////////////////////////////////////////////////////////////

export const range = (
  start: number,
  end: number | undefined = undefined,
  step = 1
) => {
  let output: Array<number> = [];
  if (typeof end === "undefined") {
    end = start;
    start = 0;
  }
  for (let i = start; i < end; i += step) {
    output.push(i);
  }
  return output;
};

////////////////////////////////////////////////////////////////////////

function arraysEq<T>(
  xs: Array<T>,
  ys: Array<T>,
  eltsEq: (x: T, y: T) => boolean
): boolean {
  if (xs.length !== ys.length) return false;
  for (let i = xs.length - 1; i >= 0; --i) {
    if (!eltsEq(xs[i], ys[i])) return false;
  }
  return true;
}

export function arraysEqFun<T>(
  eltsEq: (x: T, y: T) => boolean
): (xs: Array<T>, ys: Array<T>) => boolean {
  return (xs, ys) => arraysEq(xs, ys, eltsEq);
}

////////////////////////////////////////////////////////////////////////

export function mDataAttrIntValue(elt: HTMLElement, attrName: string) {
  const mStrValue = elt.dataset[attrName];
  const mIntValue = parseInt(mStrValue ?? "");
  if (isNaN(mIntValue)) {
    console.warn(`Bad data attr for "${attrName}": "${mStrValue}"`);
    return null;
  }
  return mIntValue;
}

export function mDataAttrStringValue(elt: HTMLElement, attrName: string) {
  const mStrValue = elt.dataset[attrName];
  if (mStrValue == null) {
    console.warn(`Bad data attr for "${attrName}": "${mStrValue}"`);
    return null;
  }
  return mStrValue;
}
