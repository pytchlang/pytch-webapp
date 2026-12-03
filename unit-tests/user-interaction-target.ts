import { UserInteractionMonitor } from "../src/model/user-interaction-count";

// The UserInteractionMonitor can only be installed once, so all specs
// share this target.  Importing this module installs the monitor.

export const userInteractionTarget = new EventTarget();
UserInteractionMonitor.install(userInteractionTarget);

/** Dispatch an event which counts as a user interaction. */
export function simulateUserInteraction(): void {
  userInteractionTarget.dispatchEvent(new Event("pointerdown"));
}
