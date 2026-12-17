/// <reference types="cypress" />

import {
  assertAccessibleName,
  assertDescriptionContains,
  assertInIDE,
  assertModalWithTitle,
  assertOnFrontPage,
  clearBrowserCache,
  interceptGetAsNotFound,
  interceptGetWithGate,
  visitFrontPage,
} from "./utils";

context("Create project from tutorial", () => {
  beforeEach(() => {
    cy.viewport(1440, 960);
    cy.pytchResetDatabase();
    assertOnFrontPage();
  });

  const dialog = () => cy.get('[role="dialog"]');
  const frontPageLaunchButton = (title: string) =>
    cy.get("button.launch-demo").filter(`:contains("${title}")`);
  const tutorialCardButton = (buttonText: string) =>
    cy
      .get('.TutorialCard[data-slug="boing"] button')
      .filter(`:contains("${buttonText}")`);

  const assertFailureReported = (displayName: string) => {
    assertModalWithTitle("Problem creating project");
    dialog().should("have.class", "TutorialLaunchFailureModal");
    dialog().contains("Technical details");
    assertAccessibleName(dialog(), "Problem creating project");
    assertDescriptionContains(
      dialog(),
      `create a project from “${displayName}”`
    );
    cy.focused().should("have.text", "OK");
  };

  const assertOnlySeedProjectExists = () => {
    cy.visit("/my-projects/");
    cy.get(".ProjectList ol li")
      .should("have.length", 1)
      .contains("Test seed project");
  };

  it("shows dialog while busy", () => {
    const releaseFetch = interceptGetWithGate("**/chase/tutorial.html");
    frontPageLaunchButton("Catch a star").focus();
    cy.realPress("Enter");
    cy.get(".GenericWorkingModal").should("have.focus");

    cy.then(releaseFetch);
    assertInIDE("flat");
    dialog().should("not.exist");
  });

  const fetchFailureSpecs = [
    { label: "content", title: "Boing", url: "**/boing/tutorial.html" },
    {
      label: "list of assets",
      title: "Catch a star",
      url: "**/chase/project-assets.json",
    },
    {
      label: "asset",
      title: "Catch a star",
      url: "**/chase/project-assets/**",
    },
  ];
  fetchFailureSpecs.forEach(({ label, title, url }) =>
    it(`reports missing ${label} for front-page card`, () => {
      interceptGetAsNotFound(url);

      frontPageLaunchButton(title).focus();
      cy.realPress("Enter");
      assertFailureReported(title);

      cy.realPress("Escape");
      dialog().should("not.exist");
      frontPageLaunchButton(title).should("have.focus");

      assertOnlySeedProjectExists();
    })
  );

  it("reports network failure, and can then retry", () => {
    clearBrowserCache();
    cy.intercept("GET", "**/chase/tutorial.html", { forceNetworkError: true });
    frontPageLaunchButton("Catch a star").focus();
    cy.realPress("Enter");
    assertFailureReported("Catch a star");
    cy.realPress("Enter");
    dialog().should("not.exist");

    // Let requests through again.
    cy.intercept("GET", "**/chase/tutorial.html", (req) => req.continue());
    cy.realPress("Enter");
    assertInIDE("flat");
  });

  it("reports malformed content as unexpected error", () => {
    clearBrowserCache();
    cy.intercept("GET", "**/chase/project-assets.json", { body: "not JSON" });
    frontPageLaunchButton("Catch a star").click();
    assertModalWithTitle("Unexpected error");
    dialog().should("have.class", "GenericErrorModal");
    cy.realPress("Enter");
    dialog().should("not.exist");
    assertOnlySeedProjectExists();
  });

  ["Tutorial", "Demo"].forEach((buttonText) =>
    it(`reports failure for "${buttonText}" button in list`, () => {
      interceptGetAsNotFound("**/boing/tutorial.html");
      cy.visit("/tutorials/");

      tutorialCardButton(buttonText).focus();
      cy.realPress("Enter");
      assertFailureReported("Boing — a Pong-like game");

      cy.realPress("Enter");
      dialog().should("not.exist");
      tutorialCardButton(buttonText).should("have.focus");
    })
  );

  it("creates no project if user navigates back while busy", () => {
    // Use in-app navigation, so that going back is a "popstate" event.
    visitFrontPage();
    cy.contains("Explore").click();
    cy.get(".dropdown-menu").contains("Tutorials").click();

    const releaseFetch = interceptGetWithGate("**/boing/tutorial.html");
    cy.intercept("GET", "**/boing/project-assets.json").as("assetList");
    tutorialCardButton("Demo").click();
    cy.get(".GenericWorkingModal");

    cy.go("back");
    dialog().should("not.exist");

    // Fetching carries on regardless, but the result should be ignored.
    cy.then(releaseFetch);
    cy.wait("@assetList");
    assertOnFrontPage();
    assertOnlySeedProjectExists();
  });
});
