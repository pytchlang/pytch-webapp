import { assertFocus, kShiftTab, realPress } from "./utils";

context("Question input panel", () => {
  before(() => {
    cy.pytchExactlyOneProject();
  });

  // Run all tests with the asking sprite both shown (question is in a
  // speech bubble) and hidden (question is the panel's prompt).
  [true, false].forEach((startShown) =>
    context(`asking sprite shown ${startShown}`, () => {
      beforeEach(() => {
        cy.pytchBuildCode(`
          import pytch

          class Interviewer(pytch.Sprite):
            Costumes = ["red-rectangle-80-60.png"]
            start_shown = ${startShown ? "True" : "False"}

            @pytch.when_key_pressed("a")
            def ask_one_question(self):
              name = self.ask_and_wait("name?")
              print(f"name {name}")

            @pytch.when_key_pressed("b")
            def ask_two_questions(self):
              name = self.ask_and_wait("name?")
              age = self.ask_and_wait("age?")
              print(f"name {name} age {age}")
        `);

        cy.pytchGreenFlag();
        assertFocus("stage");
      });

      it("focuses answer input when question asked", () => {
        realPress("a");
        assertFocus("question-answer-input");
      });

      it("has expected Tab order through panel", () => {
        realPress("a");
        assertFocus("question-answer-input");

        realPress("Tab");
        assertFocus("question-submit-button");
        realPress("Tab");
        assertFocus("flat-assets-tab");

        realPress(kShiftTab);
        assertFocus("question-submit-button");
        realPress(kShiftTab);
        assertFocus("question-answer-input");
        realPress(kShiftTab);
        assertFocus("stage");

        // The question is still pending, and we can Tab back to it and
        // answer it.
        realPress("Tab");
        assertFocus("question-answer-input");
        cy.realType("Ben\n");
        cy.pytchStdoutShouldEqual("name Ben\n");
        assertFocus("stage");
      });

      it("returns focus to stage after Enter in input", () => {
        realPress("a");
        assertFocus("question-answer-input");
        cy.realType("Ben\n");
        cy.pytchStdoutShouldEqual("name Ben\n");
        assertFocus("stage");
      });

      (["Enter", "Space"] as const).forEach((key) =>
        it(`returns focus to stage after ${key} on button`, () => {
          realPress("a");
          assertFocus("question-answer-input");
          cy.realType("Ben");
          realPress("Tab");
          assertFocus("question-submit-button");
          realPress(key);
          cy.pytchStdoutShouldEqual("name Ben\n");
          assertFocus("stage");
        })
      );

      (["keyboard", "mouse"] as const).forEach((buttonMethod) =>
        it(`focuses answer input for follow-on question (${buttonMethod})`, () => {
          realPress("b");
          assertFocus("question-answer-input");
          cy.realType("Ben\n");
          cy.get(".question-and-answer input").should("have.value", "");
          assertFocus("question-answer-input");

          cy.realType("47");
          if (buttonMethod === "keyboard") {
            realPress("Tab");
            realPress("Enter");
          } else {
            cy.get(".question-and-answer button").realClick();
          }
          cy.pytchStdoutShouldEqual("name Ben age 47\n");
          assertFocus("stage");
        })
      );
    })
  );
});
