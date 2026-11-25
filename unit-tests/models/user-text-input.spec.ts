import { assert } from "chai";
import { createStore } from "easy-peasy";
import {
  IQuestionFromVM,
  userTextInput,
} from "../../src/model/user-text-input";

describe("User text input", () => {
  const makeStore = () => createStore({ userTextInput });

  const nameQuestion: IQuestionFromVM = {
    id: 101,
    prompt: {
      kind: "text",
      text: "name?",
      intended_location: { kind: "answer-box" },
    },
  };

  const ageQuestion: IQuestionFromVM = {
    id: 102,
    prompt: {
      kind: "text",
      text: "age?",
      intended_location: { kind: "speech-bubble", speech_id: 1234 },
    },
  };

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
    assert.deepEqual(state.prompt, ageQuestion.prompt);
    assert.equal(state.answer, "");
  });

  it("tracks whether prompt is in bubble", () => {
    const store = makeStore();
    const actions = store.getActions().userTextInput;
    const assertPromptIsInBubble = (expected: boolean) =>
      assert.equal(store.getState().userTextInput.promptIsInBubble, expected);

    assertPromptIsInBubble(false);
    actions.setQuestion(nameQuestion);
    assertPromptIsInBubble(false);
    actions.setQuestion(ageQuestion);
    assertPromptIsInBubble(true);

    actions.setPromptIsInBubble(false);
    assertPromptIsInBubble(false);

    // Repeating the question should have no effect.
    actions.setQuestion(ageQuestion);
    assertPromptIsInBubble(false);

    actions.setPromptIsInBubble(true);
    assertPromptIsInBubble(true);
    actions.reset();
    assertPromptIsInBubble(false);
  });

  it("rejects question while answer submitted", () => {
    const store = makeStore();
    const actions = store.getActions().userTextInput;

    actions.setQuestion(nameQuestion);
    actions.submit();
    assert.throws(() => actions.setQuestion(ageQuestion), /submitted/);
  });
});
