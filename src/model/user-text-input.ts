import { Action, action, Thunk, thunk } from "easy-peasy";
import { IPytchAppModel } from ".";
import { propSetterAction } from "../utils";

////////////////////////////////////////////////////////////////////////////////
//
// After each project frame, there might be a question which the user's
// code has posed, via ask_and_wait().  This user-text-input model slice
// represents the the webapp's view of the state of this interaction.
// From the webapp's point of view, there can sometimes be an active
// "user text input" element.  This goes through the following states:
//
// "idle" --- no question is being asked by the VM
//
//     After a call to setQuestion(), move to:
//
// "interactable" --- there is a live question being asked by the VM,
// and the user is being given a chance to answer it; the user can
// interact with the text input element of the UI; in this state,
// repeated calls to setAnswer() are permissible
//
//     After a call to submit(), move to:
//
// "submitted" --- the user has pressed the Enter key or clicked on the
// check-box icon, to submit their response *to the webapp*; there is a
// further step required before that answer gets *to the VM*; see below
//
//     After a call to maybeAcquireSubmission(), move back to "idle".
//
// It is also permissible to call reset() while in "interactable", to
// move back to "idle".
//
// It is also permissible to call setQuestion() with a different
// question while in "interactable".  This happens if the VM cancels the
// live question (e.g., because the clone asking it has been deleted),
// and another question was queued.  Any partial answer is discarded.
//
// The main ProjectEngine.oneFrame() method takes care of moving data in
// both directions: passing a question from the VM to the webapp, and
// passing an answer from the webapp to the VM.
//
// The project within the VM reports whether a question should be live
// in the return value of its one_frame() method.  If there is a live
// question, the ProjectEngine passes it to the user-text-input model
// slice via setQuestion().
//
// In the other direction, the ProjectEngine takes care of 'acquiring'
// any submitted-to-webapp answer and passing it on to the VM.  The act
// of acquiring the answer from the user-text-input puts its state back
// to "idle".
//
// The user's answer is get/set by the QuestionInputPanel component,
// which renders the text input element, along with the live question's
// prompt, if there is one and it is not displayed in a speech bubble.

////////////////////////////////////////////////////////////////////////////////

// Where the VM intended the prompt to appear, decided once, when the
// question was asked.  There might be no such speech bubble by the time
// a frame is rendered.
//
// Property names are as used by the VM.
export type IntendedPromptLocation =
  | { kind: "answer-box" }
  | { kind: "speech-bubble"; speech_id: number };

export type QuestionPrompt =
  | { kind: "none" }
  | {
      kind: "text";
      text: string;
      intended_location: IntendedPromptLocation;
    };

// The speech-id of the bubble intended to contain the given prompt, or
// null if the prompt was not intended to be in a bubble.
export function maybeIntendedSpeechId(prompt: QuestionPrompt): number | null {
  return prompt.kind === "text" &&
    prompt.intended_location.kind === "speech-bubble"
    ? prompt.intended_location.speech_id
    : null;
}

// Description, coming from the VM, of a question which should be live.
export interface IQuestionFromVM {
  id: number;
  prompt: QuestionPrompt;
}

// Description, ready to be given to the VM, of the answer submitted by
// the user.
export interface IUserAnswerSubmissionToVM {
  questionId: number;
  answer: string;
}

// There isn't always a submitted answer.
export type MaybeUserAnswerSubmissionToVM = IUserAnswerSubmissionToVM | null;

type UserTextInputState = "idle" | "interactable" | "submitted";

export interface IUserTextInput {
  reset: Action<IUserTextInput>;

  questionId: number;
  prompt: QuestionPrompt;

  // Is the prompt currently displayed in its intended speech bubble?
  // This can change during the lifetime of a question, e.g., if the
  // sprite is hidden, or says something else.  If not in a bubble, the
  // prompt (if there is one) should be displayed in the answer box.
  promptIsInBubble: boolean;
  setPromptIsInBubble: Action<IUserTextInput, boolean>;

  // Ensure we are asking the given question as received from the VM. It
  // is permissible, and is a no-op, to make consecutive calls to
  // setQuestion() with the same question-id and no intervening
  // successful call to maybeAcquireSubmission().  A call with a
  // different question-id replaces the existing question.
  setQuestion: Action<IUserTextInput, IQuestionFromVM>;

  answer: string;
  setAnswer: Action<IUserTextInput, string>;
  submit: Action<IUserTextInput>;

  maybeAcquireSubmission: Thunk<
    IUserTextInput,
    void,
    void,
    IPytchAppModel,
    MaybeUserAnswerSubmissionToVM
  >;

  state: UserTextInputState;
}

export const userTextInput: IUserTextInput = {
  reset: action((state) => {
    // Should be enough just to go to "idle" state, but it's cleaner to
    // have a consistent state.
    state.questionId = 0;
    state.prompt = { kind: "none" };
    state.promptIsInBubble = false;
    state.answer = "";
    state.state = "idle";
  }),

  setQuestion: action((state, questionFromVM) => {
    // Slightly messy mix: error-checking / early return if no-op.

    switch (state.state) {
      case "idle":
        break;
      case "interactable":
        if (questionFromVM.id === state.questionId) {
          // Same question we already have; do nothing.
          return;
        }
        // Replace existing question, which the VM must have cancelled.
        break;
      case "submitted":
        throw Error(`cannot set question while "submitted"`);
      default:
        throw Error(`bad state ${state.state}`);
    }

    state.questionId = questionFromVM.id;
    state.prompt = questionFromVM.prompt;

    // Until the next render tells us otherwise, assume that a prompt is
    // where it was intended to be.
    state.promptIsInBubble =
      maybeIntendedSpeechId(questionFromVM.prompt) != null;

    state.answer = ""; // TODO: Allow ask/wait-answer to specify initial answer?
    state.state = "interactable";
  }),

  setPromptIsInBubble: propSetterAction("promptIsInBubble"),

  setAnswer: action((state, value) => {
    if (state.state !== "interactable")
      throw Error(`cannot set answer unless "interactable"`);

    state.answer = value;
  }),

  submit: action((state) => {
    if (state.state !== "interactable")
      throw Error(`cannot submit answer unless "interactable"`);

    state.state = "submitted";
  }),

  maybeAcquireSubmission: thunk((actions, _voidPayload, helpers) => {
    const textInput = helpers.getState();

    if (textInput.state !== "submitted") {
      return null;
    }

    const submission: IUserAnswerSubmissionToVM = {
      questionId: textInput.questionId,
      answer: textInput.answer,
    };

    actions.reset();

    return submission;
  }),

  questionId: 0,
  prompt: { kind: "none" },
  promptIsInBubble: false,
  answer: "",
  state: "idle",
};
