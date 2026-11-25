import React, { ChangeEvent } from "react";
import { useTranslation } from "react-i18next";
import { useStoreState, useStoreActions } from "../store";
import { focusOrBlurElementFun, submitOnEnterKeyFun } from "../utils";

import Form from "react-bootstrap/Form";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";

const QuestionInputPanel = () => {
  const { t } = useTranslation("ide");
  const state = useStoreState((state) => state.userTextInput.state);
  const questionId = useStoreState((state) => state.userTextInput.questionId);
  const prompt = useStoreState((state) => state.userTextInput.prompt);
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
    // take focus back when it's rendered, via the focusOrBlurFun()
    // call above.
    document.getElementById("pytch-speech-bubbles")?.focus();
  };

  const handleKeyPress = submitOnEnterKeyFun(submitAndYieldFocus, true);

  const maybePrompt =
    prompt.kind === "text" && prompt.intended_location.kind === "answer-box"
      ? prompt.text
      : null;

  // If there's a prompt, it labels the input.  Otherwise (the question
  // is in the asking sprite's speech bubble), use a generic label.
  const promptId = "pytch-question-prompt";
  const labelProps =
    maybePrompt == null
      ? { "aria-label": t("question-input.answer") }
      : { "aria-labelledby": promptId };

  // The key ensures that if one question replaces another, the input is
  // re-mounted, and so takes focus and is announced by screen readers.
  return (
    <div key={questionId} className="question-and-answer">
      {maybePrompt == null ? null : (
        <div id={promptId} className="prompt">
          {maybePrompt}
        </div>
      )}
      <div className="input">
        <Form.Control
          ref={focusOrBlurElementFun(true, true)}
          type="text"
          {...labelProps}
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
