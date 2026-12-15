/// <reference types="cypress" />

import { saveButton } from "./utils";

context("Interact with code editor", () => {
  before(() => {
    cy.pytchExactlyOneProject();
  });

  const baseProgram = "import pytch\nprint('hello')\n";
  beforeEach(() => {
    cy.pytchBuildCode("\n" + baseProgram);
    cy.pytchStdoutShouldEqual("hello\n");
  });

  it("auto-completes top-level pytch attributes", () => {
    cy.get("#pytch-ace-editor").type("pytch.st_and_wa{ctrl} ");

    // This feels quite fragile but is working for now:
    cy.get(".ace_autocomplete")
      .contains("broadcast_and_wait")
      .should("be.visible");
    cy.pytchSendKeysToApp("{enter}");

    cy.pytchCodeTextShouldContain("pytch.broadcast_and_wait");
  });

  it("auto-completes Actor methods", () => {
    cy.get("#pytch-ace-editor").type("self.sound_until{ctrl} ");
    cy.get(".ace_autocomplete")
      .contains("play_sound_until_done")
      .should("be.visible");
    cy.pytchSendKeysToApp("{enter}");
    cy.pytchCodeTextShouldContain("self.play_sound_until_done");
  });

  it("indicates when unsaved changes exist", () => {
    saveButton.shouldReactToInteraction(() => {
      cy.get("#pytch-ace-editor").type("# HELLO{enter}");
    });
    saveButton.shouldReactToInteraction(() => {
      cy.get("#pytch-ace-editor").type("# WORLD{enter}");
    });

    // This change will get lost; would be good to improve this part of
    // the user experience.
    cy.get("#pytch-ace-editor").type("# (again){enter}");
    saveButton.shouldShowUnsavedChanges();

    cy.pytchSwitchProject("Test seed");
    saveButton.shouldShowNoUnsavedChanges();
  });

  it("allows searching for text", () => {
    cy.get("#pytch-ace-editor")
      .type("\n# A needle in a haystack\n")
      .type("{ctrl}f");
    cy.get(".ace_search");
    cy.pytchSendKeysToApp("needle");
    cy.get(".ace_search").contains("1 of 1");
    cy.pytchSendKeysToApp("{esc}");
    cy.get(".ace_selected-word");
  });

  it("allows search/replace operation", () => {
    cy.get("#pytch-ace-editor")
      .type("\n# A needle in a haystack\n")
      .type("{ctrl}h");
    cy.get(".ace_search");
    cy.pytchSendKeysToApp("needle");
    cy.get(".ace_replace_form .ace_search_field").focus();
    cy.pytchSendKeysToApp("banana{enter}{esc}");
    cy.get("#pytch-ace-editor").contains("banana in a haystack");
  });

  it("ignores INS key", () => {
    // Do the final typing as one call to type(); multiple chained calls
    // seem to reset the insertion point in the Ace editor.
    cy.get("#pytch-ace-editor")
      .type("{downArrow}{downArrow}{downArrow}{end}")
      .type("# 012345{enter}")
      .type(
        "{upArrow}{home}{rightArrow}{rightArrow}A" +
          "{insert}{rightArrow}B{insert}{rightArrow}C" +
          "{insert}{rightArrow}D{insert}{rightArrow}E"
      );
    cy.pytchCodeTextShouldEqual(baseProgram + "# A0B1C2D3E45\n");
  });

  [
    {
      label: "C-return",
      keyChord: "{control}{enter}",
      expectedFocus: "stage",
    },
    /* Tried but could not get this to work under recent Ace:
    {
      label: "C-S-return",
      keyChord: "{control}{shift}{enter}",
      expectedFocus: "editor",
    },
    */
  ].forEach((spec) =>
    it(`can build project from editor keypress (${spec.label})`, () => {
      cy.pytchBuildCode(`
        import pytch

        class Beacon(pytch.Sprite):
          Costumes = []
          @pytch.when_key_pressed("x")
          def say_hello(self):
            print("hello")
      `);

      cy.pytchFocusEditor();
      cy.focused()
        .as("focusBeforeKbdCommand", { type: "static" })
        .type(spec.keyChord);

      switch (spec.expectedFocus) {
        case "stage":
          // Wait for the build to move focus before checking the output,
          // because that check clicks on the "Output" tab, and the app
          // does not move focus if the user does something meanwhile.
          cy.get("@focusBeforeKbdCommand").should("not.be.focused");
          cy.pytchStdoutShouldEqual("");
          cy.focused().type("x");
          cy.pytchStdoutShouldEqual("hello\n");
          break;
        case "editor":
          cy.get("@focusBeforeKbdCommand").should("be.focused");
          cy.focused().type("# Add this before code: x x\n\n");
          cy.pytchCodeTextShouldContain("Add this");
          cy.pytchStdoutShouldEqual("");
          break;
      }
    })
  );
});

context("Undo history", () => {
  beforeEach(() => {
    cy.pytchExactlyOneProject();
    cy.pytchFocusEditor();
  });

  it("allows undo after initial load", () => {
    cy.pytchSendKeysToApp("{end}");
    cy.pytchSendKeysToApp("hello");
    cy.pytchCodeTextShouldEqual("import pytch\n\nhello");
    cy.pytchSendKeysToApp("{ctrl}z");
    cy.pytchCodeTextShouldEqual("import pytch\n\n");
  });

  it("starts empty when project loads", () => {
    cy.pytchSendKeysToApp("{ctrl}z");
    cy.pytchSendKeysToApp("{end}");
    cy.pytchSendKeysToApp("# HELLO");
    cy.pytchCodeTextShouldEqual("import pytch\n\n# HELLO");
  });
});
