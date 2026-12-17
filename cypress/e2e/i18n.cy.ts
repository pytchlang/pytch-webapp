import { PytchProgramKind } from "../../src/model/pytch-program-types";
import { chooseUiLanguage } from "./discoverable-demos/utils";
import { assertInIDE, clickActivityTab } from "./utils";

context("Internationalisation", () => {
  const pageLanguageShouldBe = (code: string) =>
    cy.get("html").should("have.attr", "lang", code);

  const languageNamesShouldBeMarkedUp = (chooserSelector: string) =>
    ["en", "ga", "de"].forEach((code) =>
      cy
        .get(`${chooserSelector} [data-language-code="${code}"]`)
        .should("have.attr", "lang", code)
    );

  it("language choice on front page", () => {
    cy.pytchResetDatabase();

    const langSpecs = [
      { code: "en", textMatch: "A bridge from Scratch to Python" },
      { code: "ga", textMatch: "Droichead ó Scratch go Python" },
    ];

    function chooseLanguage(code: string) {
      cy.get(".NavbarLanguageChooser a.dropdown-toggle").click();
      cy.get(`.NavbarLanguageChooser a[data-language-code="${code}"]`).click();
    }

    langSpecs.forEach(({ code, textMatch }) => {
      chooseLanguage(code);
      cy.get("header p.header").should("have.length", 1).contains(textMatch);
      pageLanguageShouldBe(code);
      chooseLanguage("en");
      pageLanguageShouldBe("en");
    });

    cy.get(".NavbarLanguageChooser a.dropdown-toggle").click();
    languageNamesShouldBeMarkedUp(".NavbarLanguageChooser");
  });

  it("page language is right after reload", () => {
    cy.pytchResetDatabase();
    chooseUiLanguage("de");
    pageLanguageShouldBe("de");
    cy.reload();
    pageLanguageShouldBe("de");
    chooseUiLanguage("en");
    pageLanguageShouldBe("en");
  });

  type Spec = {
    programKind: PytchProgramKind;
    projectZipfileFixture: string;
  };

  const specs: Array<Spec> = [
    {
      programKind: "per-method",
      projectZipfileFixture: "newly-created-per-method.zip",
    },
    {
      programKind: "flat",
      projectZipfileFixture: "v4-print-things.zip",
    },
  ];

  specs.forEach((spec) => {
    it(`language choice in IDE (${spec.programKind})`, () => {
      cy.pytchResetDatabase();
      cy.pytchTryUploadZipfiles([spec.projectZipfileFixture]);
      assertInIDE(spec.programKind);

      clickActivityTab("i18n");

      const langSpecs = [
        { code: "en", textMatch: "Anything your program prints" },
        { code: "ga", textMatch: "Gach rud a phriontálann do chlár" },
      ];

      function chooseLanguage(code: string) {
        cy.get(`.LanguageChooser button[data-language-code="${code}"]`).click();
      }

      langSpecs.forEach(({ code, textMatch }) => {
        chooseLanguage(code);
        cy.get(".StandardOutputPane .info-pane-placeholder").contains(
          textMatch
        );
        pageLanguageShouldBe(code);
        chooseLanguage("en");
      });

      languageNamesShouldBeMarkedUp(".LanguageChooser");
    });
  });
});
