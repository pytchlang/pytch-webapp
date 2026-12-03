import { assert } from "chai";
import {
  FocusRequestGuard,
  UserInteractionCounter,
  UserInteractionMonitor,
} from "../src/model/user-interaction-count";
import {
  simulateUserInteraction,
  userInteractionTarget,
} from "./user-interaction-target";

describe("User interaction monitor", () => {
  const nInteractions = () => UserInteractionMonitor.instance().nInteractions;
});
