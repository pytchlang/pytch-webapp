/// <reference types="cypress" />

import {
  assertAccessibleName,
  assertDescriptionContains,
  assertNoModal,
  clearBrowserCache,
  visitFrontPage,
} from "./utils";

context("Links to unavailable external sites", () => {
  const kResearchHost = "pytch.scss.tcd.ie";
  const dialog = () => cy.get('[role="dialog"]');

  const interceptStatus = (response: object) => {
    clearBrowserCache();
    cy.intercept(
      { method: "GET", pathname: "/external-sites-status.json" },
      response
    ).as("statusFetch");
  };

  const statusListing = (unavailableHosts: Array<string>) => ({
    body: { unavailableHosts },
  });

  const visitAfterStatusFetch = (path: string) => {
    if (path === "/") {
      visitFrontPage();
    } else {
      cy.visit(path);
    }
    cy.wait("@statusFetch");
  };

  // Record, for each click reaching the document, whether the app
  // prevented its default action.  Then prevent it anyway, so the test
  // does not navigate away to the external site.
  const recordClickOutcomes = () => {
    cy.document().then((doc) => {
      let outcomes: Array<boolean> = [];
      doc.addEventListener("click", (event) => {
        outcomes.push(event.defaultPrevented);
        event.preventDefault();
      });
      cy.wrap(outcomes).as("clickOutcomes");
    });
  };

  // Visit `path`, with the status file giving `response`, and wait
  // until the app has fetched it.  Then start recording click outcomes.
  const visitWithStatus = (path: string, response: object) => {
    interceptStatus(response);
    visitAfterStatusFetch(path);
    recordClickOutcomes();
  };

  const assertLastClickPrevented = (expPrevented: boolean) => {
    cy.get<Array<boolean>>("@clickOutcomes").should((outcomes) => {
      expect(outcomes.at(-1)).to.equal(expPrevented);
    });
  };

  const footerLink = (text: string) => cy.get(".Footer a").contains(text);
  const navBannerLink = (text: string) => cy.get(".NavBar a").contains(text);

  it("shows modal instead of following link", () => {
    visitWithStatus("/", statusListing([kResearchHost]));

    footerLink("Lesson plans")
      .should("have.attr", "href", `https://${kResearchHost}/lesson-plans/`)
      .find(".ExternalLinkIndicator");
    assertAccessibleName(footerLink("Lesson plans"), "Lesson plans");

    footerLink("Lesson plans").click();
    assertLastClickPrevented(true);

    assertAccessibleName(dialog(), "Website unavailable");
    assertDescriptionContains(dialog(), kResearchHost);
    cy.focused().should("have.text", "OK");

    cy.realPress("Enter");
    assertNoModal();
    footerLink("Lesson plans").should("have.focus");
  });

  it("shows modal for nav-banner link", () => {
    visitWithStatus("/my-projects/", statusListing([kResearchHost]));

    navBannerLink("About").click();
    assertLastClickPrevented(true);
    assertAccessibleName(dialog(), "Website unavailable");
    cy.realPress("Escape");
    assertNoModal();
  });

  const spyOnStatusWarnings = () => {
    cy.on("window:before:load", (win) => {
      cy.spy(win.console, "warn").as("consoleWarn");
    });
  };

  const assertStatusWarning = (expWarning: string | null) => {
    cy.get<sinon.SinonSpy>("@consoleWarn").should((spy) => {
      const statusWarnings = spy
        .getCalls()
        .map((call) => String(call.args[0]))
        .filter((msg) => msg.startsWith("external-sites status"));
      if (expWarning == null) {
        expect(statusWarnings).to.have.length(0);
      } else {
        expect(statusWarnings).to.have.length(1);
        expect(statusWarnings[0]).to.contain(expWarning);
      }
    });
  };

  type FollowsLinkSpec = {
    label: string;
    response: object;
    expWarning: string | null;
  };
  const followsLinkSpecs: Array<FollowsLinkSpec> = [
    {
      label: "no hosts listed",
      response: statusListing([]),
      expWarning: null,
    },
    {
      label: "other host listed",
      response: statusListing(["example.com"]),
      expWarning: null,
    },
    {
      label: "status missing",
      response: { statusCode: 404 },
      expWarning: null,
    },
    {
      label: "status not JSON",
      response: {
        headers: { "content-type": "text/html" },
        body: "<!DOCTYPE html><html></html>",
      },
      expWarning: "is not valid JSON",
    },
    {
      label: "status malformed",
      response: { body: { hosts: [] } },
      expWarning: "has unexpected structure",
    },
  ];

  followsLinkSpecs.forEach(({ label, response, expWarning }) =>
    it(`follows link if ${label}`, () => {
      spyOnStatusWarnings();
      visitWithStatus("/", response);

      footerLink("Lesson plans").click();
      assertLastClickPrevented(false);
      assertNoModal();
      assertStatusWarning(expWarning);
    })
  );
});
