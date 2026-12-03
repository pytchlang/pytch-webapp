// Warping cursor to error in currently-not-active actor.
//
// Has the user clicked on a "go to location" button?  Sometimes this
// will involve selecting a different Actor, in which case we have to
// store somewhere the fact that we want to warp the relevant Ace cursor
// once that AceEditor has been loaded.

import { Uuid } from "./core-types";
import {
  FocusRequestGuard,
  UserInteractionMonitor,
} from "../../user-interaction-count";

/** Description of where "the cursor" should be warped to when the
 * chance arises, in terms of which line/col of the editor for which
 * handler.  Each individual editor has its own cursor, so "the cursor"
 * here means the cursor of the focused editor.  */
type CursorWarpTarget = {
  handlerId: Uuid;
  lineNo: number;
  colNo: number | null;
};

type GuardedCursorWarpTarget = {
  target: CursorWarpTarget;
  guard: FocusRequestGuard;
};

/** Whether there is an outstanding task of activating a particular
 * handler's editor and warping its cursor to a particular location. */
export class PendingCursorWarp {
  pending: GuardedCursorWarpTarget | null = null;

  /** Set the current pending cursor-warp target.  This can be acquired
   * later via `acquireIfForHandler()`. */
  set(target: CursorWarpTarget) {
    if (this.pending != null) {
      console.warn(
        `setting warp target while one already pending:`,
        this.pending.target
      );
    }

    this.pending = {
      target,
      guard: UserInteractionMonitor.instance().newFocusRequestGuard(),
    };
  }

  /** If the current pending cursor warp target (as set by `set()`) is
   * for the given `handlerId`, then return that warp target, also
   * _acquiring_ it, i.e., taking ownership of it from `this`, leaving
   * `this` with no live warp target.
   *
   * Otherwise, return `null`.
   *
   * Also return `null` (but still acquire the target) if the user has
   * interacted with the page since the warp was requested.  The warp
   * typically happens only once the target editor has been rendered
   * and laid out, by which time the user might have moved on, e.g., by
   * launching another modal, and we do not want to take focus from
   * where they now are. */
  acquireIfForHandler(handlerId: Uuid): CursorWarpTarget | null {
    const pending = this.pending;
    if (pending != null && pending.target.handlerId === handlerId) {
      this.pending = null;
      return pending.guard.stillWanted() ? pending.target : null;
    }

    return null;
  }
}
