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

export class FocusRequestGuard {
  private readonly startingNInteractions: number;

  constructor(private readonly counter: UserInteractionCounter) {
    this.startingNInteractions = counter.nInteractions;
  }

  stillWanted(): boolean {
    return this.counter.nInteractions === this.startingNInteractions;
  }
}
