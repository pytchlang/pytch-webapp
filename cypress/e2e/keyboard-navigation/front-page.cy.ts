/// <reference types="cypress" />

import { assertAccessibleName, assertInIDE, assertOnFrontPage } from "../utils";

/** Visit the front page and wait until it has rendered, so that Tab
 * presses are not lost while it is still loading. */
function visitFrontPage() {
  cy.visit("/");
  assertOnFrontPage();
}

/** Press Tab until the focused element satisfies `isTarget`, failing if
 * that takes more than 40 presses. */
function tabUntilFocused(
  description: string,
  isTarget: (elt: Element) => boolean
) {
  const step = (nTabsLeft: number) => {
    if (nTabsLeft === 0) {
      throw new Error(`did not reach ${description} by pressing Tab`);
    }
    cy.realPress("Tab");
    cy.document().then((doc) => {
      const focusedElt = doc.activeElement;
      if (focusedElt == null || !isTarget(focusedElt)) {
        step(nTabsLeft - 1);
      }
    });
  };
  step(40);
}

function tabToLaunchButton(title: string) {
  tabUntilFocused(
    `launch button "${title}"`,
    (elt) => elt.matches("button.launch-demo") && elt.textContent === title
  );
}

function tabToElement(selector: string) {
  tabUntilFocused(selector, (elt) => elt.matches(selector));
}

const featuredTutorials = [
  { title: "Catch a star", projectName: 'Demo of "Chase game"' },
  { title: "Boing", projectName: 'Demo of "Boing — a Pong-like game"' },
];

context("Front page keyboard navigation", () => {
  context("featured tutorials", () => {
    beforeEach(() => {
      cy.viewport(1440, 960);
      cy.pytchResetDatabase();
      assertOnFrontPage();
    });

    featuredTutorials.forEach(({ title, projectName }) =>
      it(`launches "${title}" with keyboard`, () => {
        tabToLaunchButton(title);
        assertAccessibleName(cy.focused(), title);
        cy.realPress("Enter");
        assertInIDE("flat");
        cy.title().should("eq", `Pytch: ${projectName}`);
      })
    );

    ["Code the Classics", "Wireframe magazine"].forEach((linkText) =>
      it(`opens attribution link in new tab ("${linkText}")`, () => {
        cy.get(".TutorialMiniCard a")
          .contains(linkText)
          .should("have.attr", "target", "_blank")
          .find(".opens-in-new-tab-hint.visually-hidden")
          .should("have.text", " (opens in new tab)");
      })
    );

    it("does not launch from attribution link", () => {
      cy.get(".TutorialMiniCard a")
        .contains("Code the Classics")
        .then(($a) => {
          // Stop the link opening a new tab, but let the click bubble,
          // to check that nothing else reacts to it.
          $a[0].addEventListener("click", (e) => e.preventDefault());
        })
        .click();

      // If that had launched the "Boing" demo, the app would now either
      // be busy, and so ignore this click, or have moved to the IDE.
      cy.get("button.launch-demo").contains("Catch a star").click();
      assertInIDE("flat");
      cy.title().should("eq", 'Pytch: Demo of "Chase game"');
    });
  });

  context("burger menu", () => {
    beforeEach(() => {
      cy.viewport(720, 960);
      visitFrontPage();
    });

    it("opens and closes with keyboard", () => {
      tabToElement("button.burger-menu");
      cy.focused().should("have.attr", "aria-expanded", "false");
      assertAccessibleName(cy.focused(), "Menu");
      cy.realPress("Enter");
      cy.get("button.burger-menu").should("have.attr", "aria-expanded", "true");
      cy.get("li").contains("My projects").should("be.visible");

      tabUntilFocused(
        '"My projects" link',
        (elt) => elt.textContent === "My projects"
      );

      cy.realPress("Escape");
      cy.get("li").contains("My projects").should("not.be.visible");
      cy.focused()
        .should("match", "button.burger-menu")
        .should("have.attr", "aria-expanded", "false");
    });

    it("leaves Escape in dropdown to dropdown", () => {
      tabToElement("button.burger-menu");
      cy.realPress("Enter");
      tabToElement("#nav-explore-dropdown");
      cy.realPress("Enter");
      cy.get(".dropdown-item").contains("Demos").should("be.visible");

      cy.realPress("Escape");
      cy.get(".dropdown-menu.show").should("not.exist");
      cy.focused().should("match", "#nav-explore-dropdown");
      cy.get("button.burger-menu").should("have.attr", "aria-expanded", "true");

      cy.realPress("Escape");
      cy.focused()
        .should("match", "button.burger-menu")
        .should("have.attr", "aria-expanded", "false");
    });
  });

  context("launchers", () => {
    beforeEach(() => {
      cy.viewport(1440, 960);
      visitFrontPage();
    });

    const specs = [
      {
        label: "coding journey",
        launcherSelector: ".CodingJourney button",
        modalSelector: ".CodingJourneysModal",
      },
      {
        label: "overview video",
        launcherSelector: "button.video-container",
        modalSelector: ".OverviewVideoModal",
      },
    ];

    specs.forEach(({ label, launcherSelector, modalSelector }) =>
      it(`opens and closes ${label} modal with keyboard`, () => {
        tabToElement(launcherSelector);
        cy.realPress("Enter");
        cy.get(modalSelector).should("be.visible");
        cy.realPress("Escape");
        cy.get(modalSelector).should("not.exist");
        cy.focused().should("match", launcherSelector);
      })
    );

    it("names video launcher", () => {
      assertAccessibleName(
        cy.get("button.video-container"),
        "Video overview of Pytch"
      );
    });
  });

  context("control names", () => {
    beforeEach(() => {
      cy.viewport(1440, 960);
      visitFrontPage();
    });

    const specs = [
      {
        selector: ".NavbarLanguageChooser .dropdown-toggle",
        expName: "Language",
      },
      { selector: "a.contact-us-link", expName: "Contact us" },
      { selector: "button.prev-arrow", expName: "Show previous tutorial" },
      { selector: "button.next-arrow", expName: "Show next tutorial" },
      {
        selector: ".LearnPython .annotated-screenshot:nth-child(1) a",
        expName: "Script by script",
      },
      {
        selector: ".LearnPython .annotated-screenshot:nth-child(2) a",
        expName: "One big program",
      },
      { selector: ".ContactInvitation .mail-icon a", expName: "Email us" },
    ];

    specs.forEach(({ selector, expName }) =>
      it(`names "${expName}"`, () => {
        assertAccessibleName(cy.get(selector), expName);
      })
    );

    it("marks current language", () => {
      cy.get(".NavbarLanguageChooser .dropdown-toggle").click();
      cy.get('.NavbarLanguageChooser [aria-current="true"]')
        .should("have.length", 1)
        .should("have.attr", "data-language-code", "en");
    });
  });
});
