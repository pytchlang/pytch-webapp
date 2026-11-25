import React, { ChangeEvent } from "react";
import { useTranslation } from "react-i18next";
import { useStoreState, useStoreActions } from "../store";
import { focusOrBlurElementFun, submitOnEnterKeyFun } from "../utils";

import Form from "react-bootstrap/Form";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";

// This needs to have a stable identity, so that the input takes focus
// when mounted but not each time the panel is re-rendered.
const focusElement = focusOrBlurElementFun(true, true);

const QuestionInputPanel = () => {
  const { t } = useTranslation("ide");
  const state = useStoreState((state) => state.userTextInput.state);
  const questionId = useStoreState((state) => state.userTextInput.questionId);
  const prompt = useStoreState((state) => state.userTextInput.prompt);
  const promptIsInBubble = useStoreState(
    (state) => state.userTextInput.promptIsInBubble
  );
  const answer = useStoreState((state) => state.userTextInput.answer);
  const { setAnswer, submit } = useStoreActions(
    (actions) => actions.userTextInput
  );

  const isInteractable = state === "interactable";

  if (!isInteractable) {
    return null;
  }

  const handleChange = (evt: ChangeEvent<HTMLInputElement>) =>
    setAnswer(evt.target.value);

  const submitAndYieldFocus = () => {
    submit();

    // Give the focus back to the stage (which in fact means the
    // speech-bubble layer).  If another question is queued, we'll
    // take focus back when it's rendered, via focusElement().
    document.getElementById("pytch-speech-bubbles")?.focus();
  };

  const handleKeyPress = submitOnEnterKeyFun(submitAndYieldFocus, true);

  const maybePrompt =
    prompt.kind === "text" && !promptIsInBubble ? prompt.text : null;

  // The prompt names the input, wherever the prompt is displayed.  If
  // there's no prompt, or it's blank, use a generic name.
  const promptText = prompt.kind === "text" ? prompt.text.trim() : "";
  const inputName = promptText || t("question-input.answer");

  // The key ensures that if one question replaces another, the input is
  // re-mounted, and so takes focus and is announced by screen readers.
  return (
    <div key={questionId} className="question-and-answer">
      {maybePrompt == null ? null : <div className="prompt">{maybePrompt}</div>}
      <div className="input">
        <Form.Control
          ref={focusElement}
          type="text"
          aria-label={inputName}
          value={answer}
          onChange={handleChange}
          onKeyDown={handleKeyPress}
        ></Form.Control>
        <div className="icon-container">
          <button
            type="button"
            className="check-button"
            onClick={submitAndYieldFocus}
            aria-label={t("question-input.submit")}
          >
            <FontAwesomeIcon className="check-icon fa-lg" icon="check-square" />
          </button>
        </div>
      </div>
    </div>
  );
};

export default QuestionInputPanel;
