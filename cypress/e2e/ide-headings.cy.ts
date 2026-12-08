/// <reference types="cypress" />

import {
  assertHeadingOutline,
  initSpecimenIntercepts,
  jumpToTutorialChapter,
  kFlatLessonUrl,
  kPerMethodLessonUrl,
  getActivityBarTab,
} from "./utils";
import {
  clickDemoCardTitle,
  kStructuredDemo,
  resetAndVisitDemosPage,
} from "./discoverable-demos/utils";
import { ActivityBarTabKey } from "../../src/model/junior/edit-state";

const activityTabSelector = (tab: ActivityBarTabKey) =>
  `[id="pytch:activity-bar-tab:tab:${tab}"]`;
const activityTabPanelSelector = (tab: ActivityBarTabKey) =>
  `.ActivityContent-container[id="pytch:activity-bar-tab:tabpanel:${tab}"]`;

/** Make the activity content show the given `tab`, whether or not it is
 * already showing it. */
const showActivityTab = (tab: ActivityBarTabKey) => {
  cy.get("body").then(($body) => {
    if ($body.find(activityTabPanelSelector(tab)).length === 0) {
      getActivityBarTab(tab).click();
    }
  });
  cy.get(activityTabPanelSelector(tab)).should("be.visible");
};

const hideActivityTab = (tab: ActivityBarTabKey) => {
  cy.get(activityTabPanelSelector(tab)).should("be.visible");
  getActivityBarTab(tab).click();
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
    assertHeadingOutline();
  });

  [
    { label: "flat", setup: () => cy.pytchExactlyOneProject() },
    { label: "per-method", setup: () => cy.pytchBasicJrProject() },
  ].forEach((spec) =>
    it(`has valid headings for each activity (${spec.label})`, () => {
      spec.setup();

      showActivityTab("helpsidebar");
      assertHeadingOutline();
      cy.get(".HelpSidebarSection.category-looks").click();
      cy.get(".HelpSidebarSection.category-looks").should("have.attr", "open");
      assertHeadingOutline();

      showActivityTab("keynavhelp");
      assertHeadingOutline();

      showActivityTab("i18n");
      assertHeadingOutline();

      hideActivityTab("i18n");
      assertHeadingOutline();
    })
  );

  it("has valid headings in per-method lesson", () => {
    cy.pytchResetDatabase();
    cy.visit("tutorials/?allowRandomChapterAccessInTutorials");
    cy.get('.TutorialCard[data-slug="script-by-script-catch-apple"]')
      .contains("Tutorial")
      .click();
    cy.get(".Junior-LessonContent");

    // Chapter 0 has the table of contents; chapter 1 has sub-headings.
    cy.get(".LessonTableOfContents");
    assertHeadingOutline();
    jumpToTutorialChapter(1);
    cy.get(".Junior-LessonContent h4");
    assertHeadingOutline();
  });

  it("has valid headings in flat tutorial", () => {
    cy.pytchProjectFollowingTutorial();
    cy.get(".TutorialChapter");
    assertHeadingOutline();

    // Chapter 2 has code patches; chapter 15 has a sub-heading.
    jumpToTutorialChapter(2);
    cy.get(".TutorialChapter .patch-container");
    assertHeadingOutline();
    jumpToTutorialChapter(15);
    cy.get(".TutorialChapter h4");
    assertHeadingOutline();
  });

  [
    { label: "flat", url: kFlatLessonUrl },
    { label: "per-method", url: kPerMethodLessonUrl },
  ].forEach((spec) =>
    it(`has valid headings with specimen (${spec.label})`, () => {
      cy.pytchResetDatabase();
      initSpecimenIntercepts();
      cy.visit(spec.url);
      cy.get(".specimen-name");
      assertHeadingOutline();
    })
  );

  it("has valid headings in demo sidebar", () => {
    resetAndVisitDemosPage();

    // Serve a chapter with a sub-heading in its markdown.  The generated
    // demo-catalogue fixtures have none.
    cy.intercept(
      "GET",
      new RegExp(`/${kStructuredDemo.uuid}/en/content/description\\.md$`),
      { fixture: "demo-descriptions/with-sub-heading.md" }
    );

    clickDemoCardTitle(kStructuredDemo.name);
    cy.get(".DemoSidebar .chapter-markdown h5");
    assertHeadingOutline();
    cy.get(".DemoSidebar .next-chapter").click();
    cy.get(".DemoSidebar .chapter-heading").should("contain", "Chapter 2");
    assertHeadingOutline();
  });
});
