/// <reference types="cypress" />

// The generic "working" and "error" modals are shared by the async user
// flows.  Exercise them here by creating a project from a demo.

import {
  demoCardCountShouldBe,
  demoCards,
  kUniqueDemo,
  resetAndVisitDemosPage,
  typeSearch,
} from "./discoverable-demos/utils";
import { KeyOrShortcut } from "./keyboard-navigation/utils";
import {
  assertAccessibleName,
  assertDescriptionContains,
  interceptGetAsNotFound,
  interceptGetWithGate,
} from "./utils";

context("Generic async-flow modals", () => {
  const dialog = () => cy.get('[role="dialog"]');

  const launchDemoWithKeyboard = () => {
    typeSearch(kUniqueDemo.name);
    demoCardCountShouldBe(1);
    demoCards().first().focus();
    cy.realPress("Enter");
  };

  const dismissalKeys: Array<KeyOrShortcut> = ["Enter", "Escape"];
  dismissalKeys.forEach((key) =>
    it(`work with keyboard and screen reader (${key})`, () => {
      const zipfileUrl = `**/${kUniqueDemo.uuid}/en/project.zip`;

      resetAndVisitDemosPage();
      interceptGetAsNotFound(zipfileUrl);
      const releaseFetch = interceptGetWithGate(zipfileUrl);

      launchDemoWithKeyboard();
      cy.get(".GenericWorkingModal").should("have.focus");
      assertAccessibleName(dialog(), "Working...");

      cy.then(releaseFetch);
      cy.get(".GenericErrorModal");
      assertAccessibleName(dialog(), "Unexpected error");
      assertDescriptionContains(dialog(), "there was an unexpected problem");
      assertDescriptionContains(dialog(), "Technical details");
      cy.focused().should("have.text", "OK");

      cy.realPress(key);
      dialog().should("not.exist");
      demoCards().first().should("have.focus");
    })
  );
});
