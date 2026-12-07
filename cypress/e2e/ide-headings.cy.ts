/// <reference types="cypress" />

context("IDE heading structure", () => {
  beforeEach(() => {
    cy.pytchExactlyOneProject();
  });

  const assertMainH1 = (expText: string) => {
    cy.get("main > h1").should("have.length", 1).and("have.text", expText);
  };

  it("has hidden H1 matching window title", () => {
    const expTitle = "Pytch: Test seed project";
    cy.title().should("eq", expTitle);
    assertMainH1(expTitle);

    cy.get(".StageControls .full-screen").click();
    cy.get(".leave-full-screen");
    assertMainH1(expTitle);
  });
});
