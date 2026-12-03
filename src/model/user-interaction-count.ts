// Some focus moves happen some time after the user action which asked
// for them: after a timeout, a database write, a network fetch, or
// once newly-rendered elements have been laid out.  By then, the user
// might have moved on, e.g., by clicking somewhere else or opening a
// modal dialog, and moving focus would take it away from where they
// now are.  To avoid this, such a delayed focus move is dropped if the
// user has interacted with the page since the move was requested.
//
// "Interacted" means a "pointerdown" or "keydown" event anywhere in the
// window.  We do not count "pointerup" or "keyup", because the gesture
// which requests a focus move often finishes after the request is made:
// pressing Enter on an "OK" button submits on "keydown", with "keyup"
// following; activating a button with the Space key submits on "keyup".
// Listening in the capture phase on the window means the count goes up
// before any of the app's own handlers for the same event run, so a
// request made by such a handler sees the count already including that
// event.

/** Anything which can report how many user interactions there have
 * been so far. */
export interface UserInteractionCounter {
  readonly nInteractions: number;
}

/** Counter of user interactions with the page.  There is one instance,
 * created by `install()` and obtained via `instance()`. */
export class UserInteractionMonitor implements UserInteractionCounter {
  private static installedInstance: UserInteractionMonitor | null = null;

  private count = 0;

  private constructor() {}

  /** Create the instance, arranging for every "pointerdown" or
   * "keydown" event reaching the given `target` to count as a user
   * interaction.  The app calls this once, for the window.  Throws if
   * an instance has already been installed. */
  static install(target: EventTarget): void {
    if (UserInteractionMonitor.installedInstance != null) {
      throw new Error("UserInteractionMonitor already installed");
    }

    const monitor = new UserInteractionMonitor();
    const options = { capture: true, passive: true };
    target.addEventListener("pointerdown", monitor.noteInteraction, options);
    target.addEventListener("keydown", monitor.noteInteraction, options);

    UserInteractionMonitor.installedInstance = monitor;
  }

  /** The instance created by `install()`.  Throws if `install()` has
   * not yet been called. */
  static instance(): UserInteractionMonitor {
    const monitor = UserInteractionMonitor.installedInstance;
    if (monitor == null) {
      throw new Error("UserInteractionMonitor not installed");
    }
    return monitor;
  }

  /** The number of user interactions with the page so far. */
  get nInteractions(): number {
    return this.count;
  }

  /** Create a guard for a delayed focus move being requested now. */
  newFocusRequestGuard(): FocusRequestGuard {
    return new FocusRequestGuard(this);
  }

  private noteInteraction = (): void => {
    this.count += 1;
  };
}

/** Record of whether a delayed focus move is still wanted.  Create one
 * when the move is requested, and check `stillWanted()` just before
 * moving focus.  It is no longer wanted if the given `counter` has
 * counted any user interactions in between.  In the app, create one via
 * `UserInteractionMonitor.instance().newFocusRequestGuard()`. */
export class FocusRequestGuard {
  private readonly startingNInteractions: number;

  constructor(private readonly counter: UserInteractionCounter) {
    this.startingNInteractions = counter.nInteractions;
  }

  stillWanted(): boolean {
    return this.counter.nInteractions === this.startingNInteractions;
  }
}
