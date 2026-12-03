/** Anything which can report how many user interactions there have
 * been so far. */
export interface UserInteractionCounter {
  readonly nInteractions: number;
}
