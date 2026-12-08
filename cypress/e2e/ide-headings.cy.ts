/// <reference types="cypress" />

const activityTabSelector = (tab: string) =>
  `[id="pytch:activity-bar-tab:tab:${tab}"]`;
const activityTabPanelSelector = (tab: string) =>
  `.ActivityContent-container[id="pytch:activity-bar-tab:tabpanel:${tab}"]`;

/** Make the activity content show the given `tab`, whether or not it is
 * already showing it. */
const showActivityTab = (tab: string) => {
  cy.get("body").then(($body) => {
    if ($body.find(activityTabPanelSelector(tab)).length === 0) {
      cy.get(activityTabSelector(tab)).click();
    }
  });
  cy.get(activityTabPanelSelector(tab)).should("be.visible");
};

const hideActivityTab = (tab: string) => {
  cy.get(activityTabPanelSelector(tab)).should("be.visible");
  cy.get(activityTabSelector(tab)).click();
  cy.get(".ActivityContent-container").should("not.exist");
};

context("IDE heading structure", () => {
  const assertMainH1 = (expText: string) => {
    cy.get("main > h1").should("have.length", 1).and("have.text", expText);
  };

  it("has hidden H1 matching window title", () => {
    cy.pytchExactlyOneProject();
    const expTitle = "Pytch: Test seed project";
    cy.title().should("eq", expTitle);
    assertMainH1(expTitle);

    cy.get(".StageControls .full-screen").click();
    cy.get(".leave-full-screen");
    assertMainH1(expTitle);
  });
});
