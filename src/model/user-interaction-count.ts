/** Anything which can report how many user interactions there have
 * been so far. */
export interface UserInteractionCounter {
  readonly nInteractions: number;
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
