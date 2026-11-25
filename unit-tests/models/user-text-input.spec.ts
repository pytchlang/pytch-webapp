import { assert } from "chai";
import { createStore } from "easy-peasy";
import { userTextInput } from "../../src/model/user-text-input";

describe("User text input", () => {
  const makeStore = () => createStore({ userTextInput });

  const nameQuestion = { id: 101, prompt: "name?" };
  const ageQuestion = { id: 102, prompt: "age?" };

  it("ignores repeat of live question", () => {
    const store = makeStore();
    const actions = store.getActions().userTextInput;

    actions.setQuestion(nameQuestion);
    actions.setAnswer("Be");
    actions.setQuestion(nameQuestion);

    const state = store.getState().userTextInput;
    assert.equal(state.state, "interactable");
    assert.equal(state.questionId, 101);
    assert.equal(state.answer, "Be");
  });

  it("allows live question to be replaced", () => {
    const store = makeStore();
    const actions = store.getActions().userTextInput;

    actions.setQuestion(nameQuestion);
    actions.setAnswer("Be");
    actions.setQuestion(ageQuestion);

    const state = store.getState().userTextInput;
    assert.equal(state.state, "interactable");
    assert.equal(state.questionId, 102);
    assert.equal(state.prompt, "age?");
    assert.equal(state.answer, "");
  });

  it("rejects question while answer submitted", () => {
    const store = makeStore();
    const actions = store.getActions().userTextInput;

    actions.setQuestion(nameQuestion);
    actions.submit();
    assert.throws(() => actions.setQuestion(ageQuestion), /submitted/);
  });
});
