import { RefObject, useEffect, useRef } from "react";

/** Return a ref whose element will be given focus when the calling
 * component mounts.
 *
 * In a component rendering a `Modal`, use this instead of `autoFocus`,
 * which does not work if the modal replaces another one: The old
 * modal, on unmounting, gives focus back to whatever had it before, and
 * then the new modal gives focus to its whole dialog.  An effect in the
 * component rendering the new modal runs after all that. */
export function useFocusOnMount<
  EltT extends HTMLElement,
>(): RefObject<EltT | null> {
  const ref = useRef<EltT>(null);
  useEffect(() => ref.current?.focus(), []);
  return ref;
}
