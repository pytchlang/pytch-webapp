/// <reference types="cypress" />

import { assertAccessibleName, interviewerProgram } from "./utils";

context("Ask question and wait for answer", () => {
  before(() => {
    cy.pytchExactlyOneProject();
  });

  const speechBubble = () => cy.get(".speech-bubble");
  const questionPrompt = () => cy.get(".question-and-answer .prompt");
  const answerInput = () => cy.get(".question-and-answer input");

  const submitMethods = ["enter", "click"] as const;
  type SubmitMethod = (typeof submitMethods)[number];

  const submitQuestionAnswer = (answer: string, method: SubmitMethod) => {
    cy.pytchSendKeysToApp(answer);
    if (method === "enter") {
      cy.pytchSendKeysToApp("\n");
    } else {
      cy.get('.question-and-answer button[aria-label="Submit answer"]').click();
    }
  };

  [
    {
      tag: "shown",
      startShown: true,
      questionSelectorFun: speechBubble,
      absentSelectorFun: questionPrompt,
    },
    {
      tag: "hidden",
      startShown: false,
      questionSelectorFun: questionPrompt,
      absentSelectorFun: speechBubble,
    },
  ].forEach((spec) =>
    it(`can ask questions sequentially (${spec.tag})`, () => {
      cy.pytchBuildCode(interviewerProgram(spec.startShown));

      cy.pytchShouldHaveBuiltWithoutErrors();
      spec.questionSelectorFun().should("not.exist");
      spec.absentSelectorFun().should("not.exist");

      cy.pytchSendKeysToProject("b");
      spec.absentSelectorFun().should("not.exist");
      spec.questionSelectorFun().contains("name?");

      submitQuestionAnswer("Ben", "click");
      spec.absentSelectorFun().should("not.exist");
      spec.questionSelectorFun().contains("age?");

      submitQuestionAnswer("47", "enter");
      spec.questionSelectorFun().should("not.exist");
      spec.absentSelectorFun().should("not.exist");
      cy.get("#pytch-speech-bubbles").should("be.focused");
      cy.pytchStdoutShouldEqual("name Ben age 47\n");
    })
  );

  submitMethods.forEach((submitMethod) =>
    it(`can queue questions (${submitMethod})`, () => {
      cy.pytchBuildCode(`
        import pytch

        class Banana(pytch.Sprite):
          Costumes = []
          @pytch.when_key_pressed("b")
          def ask_question(self):
            name = self.ask_and_wait("name?")
            print(f"Hello, {name}!")

        class Orange(pytch.Sprite):
          Costumes = []
          @pytch.when_key_pressed("o")
          def ask_question(self):
            age = self.ask_and_wait("age?")
            print(f"You are {age}")
      `);

      cy.pytchShouldHaveBuiltWithoutErrors();

      // Trigger the Banana's question.
      cy.pytchSendKeysToProject("b");
      speechBubble().should("not.exist");
      questionPrompt().contains("name?");
      cy.pytchStdoutShouldEqual("");

      // Trigger the Orange's question; but nothing should change,
      // because the Banana is still waiting for its answer.  We need to
      // explicitly send the keys to the /project/, because the focus is
      // in the question/answer box.
      cy.pytchSendKeysToProject("o");
      speechBubble().should("not.exist");
      questionPrompt().contains("name?");
      cy.pytchStdoutShouldEqual("");

      // Direct focus back to answer box, then answer the "name?"
      // question.  Should see the output, and the next question in the
      // queue should appear.
      cy.get(".question-and-answer input").focus();
      submitQuestionAnswer("Ben", submitMethod);
      cy.pytchStdoutShouldEqual("Hello, Ben!\n");
      speechBubble().should("not.exist");
      questionPrompt().contains("age?");

      // Answer the "age?" question.  Should see the output, and no
      // further questions.
      submitQuestionAnswer("47", submitMethod);
      cy.get("#pytch-speech-bubbles").should("be.focused");

      cy.pytchStdoutShouldEqual("Hello, Ben!\nYou are 47\n");
      speechBubble().should("not.exist");
      questionPrompt().should("not.exist");
    })
  );

  context("question of deleted clone", () => {
    beforeEach(() => {
      cy.pytchBuildCode(`
        import pytch

        class Banana(pytch.Sprite):
          Costumes = ["red-rectangle-80-60.png"]

          @pytch.when_key_pressed("c")
          def make_clone(self):
            self.create_clone()

          @pytch.when_I_start_as_a_clone
          def ask_name(self):
            self.go_to_xy(-100, 0)
            self.ask_and_wait("name?")

          @pytch.when_key_pressed("d")
          def delete(self):
            self.delete_this_clone()

        class Orange(pytch.Sprite):
          Costumes = ["red-rectangle-80-60.png"]

          @pytch.when_key_pressed("o")
          def ask_age(self):
            age = self.ask_and_wait("age?")
            print(f"You are {age}")
      `);
      cy.pytchShouldHaveBuiltWithoutErrors();
      cy.pytchSendKeysToProject("c");
      assertAccessibleName(answerInput(), "name?");
      cy.pytchSendKeysToApp("Be");
    });

    it("is removed", () => {
      cy.pytchSendKeysToProject("d");
      answerInput().should("not.exist");
      speechBubble().should("not.exist");
    });

    it("is replaced by queued question", () => {
      cy.pytchSendKeysToProject("o");
      speechBubble().should("have.length", 2);
      cy.get("#pytch-speech-bubbles").should("be.focused");

      cy.pytchSendKeysToProject("d");
      speechBubble().should("have.length", 1).contains("age?");
      answerInput().should("be.focused").and("have.value", "");
      assertAccessibleName(answerInput(), "age?");

      submitQuestionAnswer("47", "enter");
      cy.pytchStdoutShouldEqual("You are 47\n");
      answerInput().should("not.exist");
      speechBubble().should("not.exist");
    });
  });

  it("gives focus to stage if question withdrawn", () => {
    cy.pytchBuildCode(`
      import pytch

      class Banana(pytch.Sprite):
        Costumes = ["red-rectangle-80-60.png"]

        @pytch.when_key_pressed("c")
        def make_clone(self):
          self.create_clone()

        @pytch.when_I_start_as_a_clone
        def ask_name(self):
          self.go_to_xy(-100, 0)
          self.ask_and_wait("name?")

        @pytch.when_I_start_as_a_clone
        def vanish(self):
          pytch.wait_seconds(1.5)
          self.delete_this_clone()
    `);
    cy.pytchShouldHaveBuiltWithoutErrors();

    // The clone deletes itself while the user is typing an answer.
    cy.pytchSendKeysToProject("c");
    answerInput().should("be.focused");
    cy.pytchSendKeysToApp("Be");
    answerInput().should("not.exist");
    cy.get("#pytch-speech-bubbles").should("be.focused");
  });

  context("prompt's intended speech bubble", () => {
    beforeEach(() => {
      cy.pytchBuildCode(interviewerProgram(true));
      cy.pytchShouldHaveBuiltWithoutErrors();
      cy.pytchSendKeysToProject("a");
      speechBubble().should("have.length", 1).contains("name?");
      questionPrompt().should("not.exist");
    });

    // The accessible name should not depend on where the prompt is.
    const assertPromptInPanel = () => {
      questionPrompt().should("have.text", "name?");
      assertAccessibleName(answerInput(), "name?");
    };

    const submitAndAssertFinished = () => {
      answerInput().focus();
      submitQuestionAnswer("Ben", "enter");
      cy.pytchStdoutShouldEqual("name Ben\n");
      answerInput().should("not.exist");
    };

    it("is absent while sprite is hidden", () => {
      cy.pytchSendKeysToProject("h");
      speechBubble().should("not.exist");
      assertPromptInPanel();

      cy.pytchSendKeysToProject("v");
      speechBubble().contains("name?");
      questionPrompt().should("not.exist");

      submitAndAssertFinished();
      speechBubble().should("not.exist");
    });

    it("is replaced by other speech", () => {
      cy.pytchSendKeysToProject("s");
      speechBubble().should("have.length", 1).contains("hello");
      assertPromptInPanel();

      submitAndAssertFinished();
      speechBubble().contains("hello");
    });

    it("is removed by empty speech", () => {
      cy.pytchSendKeysToProject("n");
      speechBubble().should("not.exist");
      assertPromptInPanel();
      submitAndAssertFinished();
    });

    it("does not affect focus or partial answer", () => {
      cy.pytchSendKeysToApp("Be");

      cy.pytchSendKeysToProject("h");
      assertPromptInPanel();
      cy.get("#pytch-speech-bubbles").should("be.focused");
      answerInput().should("have.value", "Be");

      cy.pytchSendKeysToProject("v");
      questionPrompt().should("not.exist");
      cy.get("#pytch-speech-bubbles").should("be.focused");
      answerInput().should("have.value", "Be");
    });
  });

  [true, false].forEach((startShown) =>
    it(`names answer input and button (shown ${startShown})`, () => {
      cy.pytchBuildCode(interviewerProgram(startShown));

      cy.pytchSendKeysToProject("a");
      const panelElt = (selector: string) =>
        cy.get(`.question-and-answer ${selector}`);
      assertAccessibleName(panelElt("input"), "name?");
      assertAccessibleName(panelElt("button"), "Submit answer");
    })
  );

  [
    { label: "None", askCall: "pytch.ask_and_wait(None)" },
    { label: "empty", askCall: 'self.ask_and_wait("")' },
    { label: "blank", askCall: 'self.ask_and_wait("  ")' },
  ].forEach((spec) =>
    it(`names answer input if no prompt (${spec.label})`, () => {
      cy.pytchBuildCode(`
        import pytch

        class Interviewer(pytch.Sprite):
          Costumes = ["red-rectangle-80-60.png"]

          @pytch.when_key_pressed("a")
          def ask_question(self):
            ${spec.askCall}
      `);

      cy.pytchSendKeysToProject("a");
      assertAccessibleName(answerInput(), "Your answer");
      questionPrompt().should("not.exist");
    })
  );

  it("resets question on opening project", () => {
    cy.pytchBuildCode(interviewerProgram(false));

    cy.pytchSendKeysToProject("a");
    questionPrompt().contains("name?");

    cy.pytchSwitchProject("Test seed project");
    questionPrompt().should("not.exist");
  });

  it("resets question on red stop", () => {
    cy.pytchBuildCode(interviewerProgram(false));

    cy.pytchSendKeysToProject("a");
    questionPrompt().contains("name?");

    cy.pytchRedStop();
    questionPrompt().should("not.exist");
  });
});
