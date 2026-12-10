/// <reference types="cypress" />

function doNothing() {
  /* Do nothing. */
}

context("Interaction with the stage", () => {
  beforeEach(() => {
    cy.pytchExactlyOneProject();
  });

  const clickSpecs = [
    {
      label: "after build",
      furtherAction: doNothing,
    },
    {
      label: "after build then red-stop",
      furtherAction: () => cy.pytchRedStop(),
    },
  ];

  clickSpecs.forEach((spec) =>
    it(`directs mouse clicks to stage (${spec.label})`, () => {
      cy.pytchBuildCode(`
        import pytch

        class Monitor(pytch.Sprite):
          Costumes = ["red-rectangle-80-60.png"]
          @pytch.when_green_flag_clicked
          def say_bananas(self):
            print("bananas")
          @pytch.when_this_sprite_clicked
          def say_hello(self):
            print("hello")
      `);

      // Just build, to emulate user interaction just with "BUILD" button,
      // rather than the user then clicking on the Errors tab to check for
      // errors, which is what pytchShouldHaveBuiltWithoutErrors() would
      // do.
      cy.pytchBuild();
      cy.get("#pytch-speech-bubbles").should("be.focused");
      cy.pytchStdoutShouldEqual(`bananas\n`);

      spec.furtherAction();
      cy.get("#pytch-speech-bubbles").should("be.focused");

      // The sprite is in the centre of the stage, so should receive this
      // click:
      cy.focused().click("center");
      cy.pytchStdoutShouldEqual(`bananas\nhello\n`);

      // Just inside top-left of 80x60 sprite centred on stage should
      // result in additional output:
      cy.focused().click(201, 151);
      cy.pytchStdoutShouldEqual(`bananas\nhello\nhello\n`);

      // Just OUTside top-left of 80x60 sprite centred on stage should
      // NOT result in any more output:
      cy.focused().click(199, 149);
      cy.pytchStdoutShouldEqual(`bananas\nhello\nhello\n`);
    })
  );

  [
    { label: "default-size", setupFun: doNothing },
    { label: "min-size", setupFun: () => cy.viewport(960, 960) },
  ].forEach((spec) =>
    it(`computes click coords (${spec.label} stage)`, () => {
      spec.setupFun();

      cy.pytchBuildCode(`
        import pytch
        locations = [(x, y) for x in [-240, 240] for y in [-180, 180]]
        class Monitor(pytch.Sprite):
          Costumes = ["red-rectangle-80-60.png"]
          @pytch.when_green_flag_clicked
          def shrink(self):
            self.set_size(0.25)
            self.n_clicks = 0
            self.next_location_idx = 0
            print("ready")
          @pytch.when_this_sprite_clicked
          def say_hello(self):
            self.n_clicks += 1
            print("hello", self.n_clicks, self.x_position, self.y_position)
          @pytch.when_key_pressed("m")
          def next_location(self):
            self.go_to_xy(*locations[self.next_location_idx])
            self.next_location_idx += 1
            print("moved", self.n_clicks)
    `);

      cy.pytchGreenFlag();
      cy.pytchStdoutShouldContain("ready\n");
      cy.pytchClickStage(0, 0);
      cy.pytchStdoutShouldContain("hello 1 0 0\n");

      cy.pytchSendKeysToApp("m");
      cy.pytchStdoutShouldContain("moved 1\n");
      cy.pytchClickStage(-230, -170);
      cy.pytchClickStage(-239, -179);
      cy.pytchStdoutShouldContain("hello 2 -240 -180\n");

      cy.pytchSendKeysToApp("m");
      cy.pytchStdoutShouldContain("moved 2\n");
      cy.pytchClickStage(-230, 170);
      cy.pytchClickStage(-239, 179);
      cy.pytchStdoutShouldContain("hello 3 -240 180\n");

      cy.pytchSendKeysToApp("m");
      cy.pytchStdoutShouldContain("moved 3\n");
      cy.pytchClickStage(230, -170);
      cy.pytchClickStage(239, -179);
      cy.pytchStdoutShouldContain("hello 4 240 -180\n");

      cy.pytchSendKeysToApp("m");
      cy.pytchStdoutShouldContain("moved 4\n");
      cy.pytchClickStage(230, 170);
      cy.pytchClickStage(239, 179);
      cy.pytchStdoutShouldContain("hello 5 240 180\n");
    })
  );
});

context("Selection of stage content", () => {
  beforeEach(() => {
    cy.pytchExactlyOneProject();
  });

  // Use real (CDP) double-clicks, since Cypress's synthetic dblclick()
  // does not make the browser select anything.
  const doubleClickShouldNotSelect = (selector: string) => {
    cy.window().then((win) => win.getSelection()?.removeAllRanges());
    cy.get(selector).realClick({ clickCount: 2 });
    cy.window().should((win) => {
      const selection = win.getSelection();
      expect(selection?.toString()).equal("");
      expect(selection?.isCollapsed ?? true).equal(true);
    });
  };

  it("does not select anything on double-click of stage", () => {
    cy.pytchBuildCode(`
      import pytch
    `);
    doubleClickShouldNotSelect("#pytch-speech-bubbles");
  });

  it("does not let user select speech-bubble text", () => {
    cy.pytchBuildCode(`
      import pytch

      class Banana(pytch.Sprite):
        Costumes = ["red-rectangle-80-60.png"]

        @pytch.when_green_flag_clicked
        def start(self):
          self.say("Hello world")
    `);
    cy.pytchGreenFlag();
    doubleClickShouldNotSelect("div.speech-bubble");
  });
});
