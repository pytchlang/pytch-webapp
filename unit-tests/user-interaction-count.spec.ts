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

  it("counts pointerdown and keydown but not up events", () => {
    const count0 = nInteractions();
    userInteractionTarget.dispatchEvent(new Event("pointerdown"));
    userInteractionTarget.dispatchEvent(new Event("keydown"));
    assert.equal(nInteractions(), count0 + 2);

    userInteractionTarget.dispatchEvent(new Event("pointerup"));
    userInteractionTarget.dispatchEvent(new Event("keyup"));
    userInteractionTarget.dispatchEvent(new Event("click"));
    assert.equal(nInteractions(), count0 + 2);
  });

  it("rejects second install", () => {
    assert.throws(
      () => UserInteractionMonitor.install(new EventTarget()),
      "already installed"
    );
  });

  it("guard is wanted until next interaction", () => {
    const guard = UserInteractionMonitor.instance().newFocusRequestGuard();
    assert.isTrue(guard.stillWanted());
    assert.isTrue(guard.stillWanted());
    simulateUserInteraction();
    assert.isFalse(guard.stillWanted());
  });

  it("guard works with any counter", () => {
    let count = 3;
    const counter: UserInteractionCounter = {
      get nInteractions() {
        return count;
      },
    };
    const guard = new FocusRequestGuard(counter);
    assert.isTrue(guard.stillWanted());
    count += 1;
    assert.isFalse(guard.stillWanted());
  });
});
