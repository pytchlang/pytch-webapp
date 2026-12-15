/// <reference types="cypress" />

import { assertInIDE, assertOnFrontPage, visitFrontPage } from "./utils";

context("Announce arrival in IDE", () => {
  const arrivalStatusShouldBe = (expText: string) =>
    cy.get('.ArrivalStatus[role="status"]').should("have.text", expText);

  it("announces demo launched from front page", () => {
    cy.viewport(1440, 960);
    visitFrontPage();
    arrivalStatusShouldBe("");
    cy.get("button.launch-demo").contains("Catch a star").click();
    assertInIDE("flat");
    arrivalStatusShouldBe('Project ready: Demo of "Chase game"');
  });

  it("announces each arrival at same project", () => {
    cy.pytchResetDatabase();
    cy.contains("My projects").click();
    arrivalStatusShouldBe("");
    cy.contains("Test seed project").click();
    assertInIDE("flat");
    arrivalStatusShouldBe("Project ready: Test seed project");

    cy.go("back");
    cy.get(".ProjectList");
    arrivalStatusShouldBe("");

    cy.go("forward");
    assertInIDE("flat");
    arrivalStatusShouldBe("Project ready: Test seed project");

    cy.pytchHomeFromIDE();
    assertOnFrontPage();
    arrivalStatusShouldBe("");
  });
});
