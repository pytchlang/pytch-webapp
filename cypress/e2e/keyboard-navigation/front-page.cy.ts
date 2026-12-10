/// <reference types="cypress" />

import { assertAccessibleName, assertInIDE } from "../utils";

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

const featuredTutorials = [
  { title: "Catch a star", projectName: 'Demo of "Chase game"' },
  { title: "Boing", projectName: 'Demo of "Boing — a Pong-like game"' },
];

context("Front page keyboard navigation", () => {
  context("featured tutorials", () => {
    beforeEach(() => {
      cy.viewport(1440, 960);
      cy.pytchResetDatabase();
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
  });
});
