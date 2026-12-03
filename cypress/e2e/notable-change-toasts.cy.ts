import {
  clickUniqueButton,
  eventHandlerCodeShouldEqual,
  launchAdd,
  launchCropAssetByIndex,
  launchDeleteActorByIndex,
  launchDeleteAssetByIndex,
  launchRenameActorByIndex,
  launchRenameAssetByIndex,
  ScriptOps,
  selectActorAspect,
  selectSprite,
  settleModalDialog,
} from "./junior/utils";
import { assertFocus, realPress } from "./keyboard-navigation/utils";
import { GatedDelay } from "./utils";

////////////////////////////////////////////////////////////////////////

function assertNoToasts() {
  cy.get(".toast-body").should("have.length", 0);
}

type FailurePredicate = {
  selector: string;
  reportMatch: string | RegExp;
};

type ItShowsToastForDescriptor = {
  only?: boolean;
  setup: () => void;
  submit: () => void;
  assertCompletion?: () => void;
  failurePredicate?: FailurePredicate;
  toastBodyMatch: string | RegExp | null;
  dismissFun: (gatedDelay: GatedDelay) => void;
};

function kDismissEffluxionOfTime(gatedDelay: GatedDelay) {
  gatedDelay.release();
}
// The modal dialog whose action produced the toast might have
// scheduled a delayed focus move, e.g., to the asset it acted on.  If
// that move happened after we focused part of the toast, our key press
// would go to the wrong element.  A real user would reach the toast by
// pressing keys, which cancels such a delayed move (see
// FocusRequestGuard), but Cypress's focus() does not.  So first press
// a key which has no effect of its own.
function cancelPendingFocusMoves() {
  realPress("Shift");
}

function kDismissEscapeKey(_gatedDelay: GatedDelay) {
  cancelPendingFocusMoves();
  cy.get(".toast-container > .toast").focus();
  realPress("Escape");
}
function kDismissSpaceOnCloseButton(_gatedDelay: GatedDelay) {
  cancelPendingFocusMoves();
  cy.get(".toast-container .toast-header button").focus();
  realPress("Space");
}

function itShowsToastFor(label: string, descr: ItShowsToastForDescriptor) {
  const createTest = descr.only ?? false ? it.only : it;

  createTest(label, () => {
    descr.setup();

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    cy.window().then(async (window: any) => {
      const gatedDelay = GatedDelay.installNew(window);
      const dismiss = () => descr.dismissFun(gatedDelay);
      descr.submit();
      descr.assertCompletion?.();
      if (descr.failurePredicate != null) {
        const failPred = descr.failurePredicate;
        cy.get(failPred.selector).contains(failPred.reportMatch);
        settleModalDialog("OK");
      }
      if (descr.toastBodyMatch != null) {
        cy.get(".toast-body")
          .should("have.length", 1)
          .contains(descr.toastBodyMatch)
          .then(() => {
            dismiss();
            assertNoToasts();
          });
      } else {
        dismiss();
      }
    });
  });
}

////////////////////////////////////////////////////////////////////////

context("Toasts are generated (s/b/s)", () => {
  beforeEach(() => {
    cy.pytchResetDatabase();
    cy.pytchTryUploadZipfiles(["newly-created-per-method.zip"]);
  });

  itShowsToastFor("add sprite", {
    setup: launchAdd.sprite,
    submit: () => settleModalDialog("OK"),
    toastBodyMatch: "“Sprite1” added to",
    dismissFun: kDismissEffluxionOfTime,
  });

  itShowsToastFor("rename sprite", {
    setup: () => {
      launchRenameActorByIndex(1);
      cy.get(".modal-body input").type("{selectAll}{del}PythonLogo");
    },
    submit: () => settleModalDialog("OK"),
    toastBodyMatch: "Sprite renamed to “PythonLogo”",
    dismissFun: kDismissEscapeKey,
  });

  itShowsToastFor("delete sprite", {
    setup: () => launchDeleteActorByIndex(1),
    submit: () => settleModalDialog("DELETE"),
    toastBodyMatch: "“Snake” deleted from",
    dismissFun: kDismissEffluxionOfTime,
  });

  itShowsToastFor("rename asset", {
    setup: () => {
      selectSprite("Snake");
      selectActorAspect("Costumes");
      launchRenameAssetByIndex(0);
      cy.get(".CompoundTextInput input").type("{selectAll}{del}two-snakes");
    },
    submit: () => settleModalDialog("Rename"),
    assertCompletion: () => {
      assertFocus("appearance-card", 0);
    },
    toastBodyMatch: "Costume renamed to “two-snakes.png”",
    dismissFun: kDismissSpaceOnCloseButton,
  });

  const goodPngs = [
    "green-circle-64.png",
    "purple-circle-64.png",
    "red-rectangle-80-60.png",
  ];

  const badPngs = ["not-really-a-png.png", "contains-an-empty-file.zip"];

  itShowsToastFor("rename asset (fail)", {
    setup: () => {
      selectSprite("Snake");
      selectActorAspect("Costumes");
      launchAdd.assetFromThisDevice([goodPngs[0]]);
      settleModalDialog("Add to sprite");
      launchRenameAssetByIndex(0);
      cy.get(".CompoundTextInput input").type(
        "{selectAll}{del}green-circle-64"
      );
    },
    submit: () => clickUniqueButton("Rename"),
    toastBodyMatch: null,
    failurePredicate: {
      selector: ".RenameAssetModal-failure",
      reportMatch: /this sprite already has/,
    },
    dismissFun: kDismissEffluxionOfTime,
  });

  itShowsToastFor("crop/rescale image", {
    setup: () => {
      selectSprite("Snake");
      selectActorAspect("Costumes");
      launchCropAssetByIndex(0);
      // We don't have to actually adjust it to get notification.
    },
    submit: () => settleModalDialog("OK"),
    toastBodyMatch: "Crop/scale for costume “python-logo.png” updated",
    dismissFun: kDismissSpaceOnCloseButton,
  });

  itShowsToastFor("delete costume", {
    setup: () => {
      selectSprite("Snake");
      selectActorAspect("Costumes");
      launchDeleteAssetByIndex(0);
    },
    submit: () => settleModalDialog("DELETE"),
    toastBodyMatch: "Costume “python-logo.png” deleted from",
    dismissFun: kDismissEffluxionOfTime,
  });

  function itShowsToastForAddAssets(
    nGoodAndBad: [number, number],
    toastBodyMatch: string | RegExp | null,
    failureReportMatch?: string | RegExp
  ) {
    const [nGood, nBad] = nGoodAndBad;
    const filePaths = goodPngs.slice(0, nGood).concat(badPngs.slice(0, nBad));
    const submitFun = nBad === 0 ? settleModalDialog : clickUniqueButton;
    const failurePredicate =
      failureReportMatch == null
        ? undefined
        : {
            selector: ".modal.add-asset-failures",
            reportMatch: failureReportMatch,
          };

    // There is no toast to find if nothing succeeded, in which
    // case just allow time to pass.
    const dismissFun =
      nGood === 0 ? kDismissEffluxionOfTime : kDismissEscapeKey;

    itShowsToastFor(`add costumes (${nGood} success, ${nBad} failure)`, {
      setup: () => {
        selectSprite("Snake");
        selectActorAspect("Costumes");
        launchAdd.assetFromThisDevice(filePaths);
      },
      submit: () => submitFun("Add to sprite"),
      failurePredicate,
      toastBodyMatch,
      dismissFun,
    });
  }

  itShowsToastForAddAssets([0, 1], null, /problem creating image.*not-really/);

  itShowsToastForAddAssets(
    [0, 2],
    null,
    /problem creating image.*not-really.*contains-an-empty/
  );

  itShowsToastForAddAssets(
    [1, 0],
    "Image “green-circle-64.png” added from this device"
  );

  itShowsToastForAddAssets(
    [1, 1],
    /“green-circle-64.png” added.*An image could not be added/,
    /problem creating image.*not-really/
  );

  itShowsToastForAddAssets(
    [1, 2],
    /“green-circle-64.png” added.*2 images could not be added/,
    /problem creating image.*not-really.*contains-an-empty/
  );

  itShowsToastForAddAssets([3, 0], "3 images added from this device");

  itShowsToastForAddAssets(
    [3, 1],
    /3 images added.*An image could not be added/,
    /problem creating image.*not-really/
  );

  itShowsToastForAddAssets(
    [3, 2],
    /3 images added.*2 images could not be added/,
    /problem creating image.*not-really.*contains-an-empty/
  );

  itShowsToastFor("add script", {
    setup: () => {
      selectSprite("Snake");
      selectActorAspect("Code");
      launchAdd.script();
      ScriptOps.selectHatBlock("start-as-clone");
    },
    submit: () => settleModalDialog("OK"),
    toastBodyMatch: /New “start as clone”.*the sprite “Snake”/,
    dismissFun: kDismissEffluxionOfTime,
  });

  itShowsToastFor("update script", {
    setup: () => {
      selectSprite("Snake");
      selectActorAspect("Code");
      ScriptOps.chooseHandlerDropdownItem(0, "Change hat block");
      ScriptOps.selectHatBlock("start-as-clone");
    },
    submit: () => settleModalDialog("OK"),
    toastBodyMatch: /Script.*changed to “start as clone”/,
    dismissFun: kDismissEscapeKey,
  });

  itShowsToastFor("delete script", {
    setup: () => {
      selectSprite("Snake");
      selectActorAspect("Code");
      ScriptOps.chooseHandlerDropdownItem(0, "DELETE");
    },
    submit: () => settleModalDialog("DELETE"),
    toastBodyMatch: /“green flag clicked” script deleted.*“Snake”/,
    dismissFun: kDismissEffluxionOfTime,
  });
});

context("Toasts do not steal focus", () => {
  beforeEach(() => {
    cy.pytchResetDatabase();
    cy.pytchTryUploadZipfiles(["newly-created-per-method.zip"]);
  });

  it("code editor focus", () => {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    cy.window().then(async (window: any) => {
      const gatedDelay = GatedDelay.installNew(window);

      selectSprite("Snake");
      selectActorAspect("Code");
      launchAdd.script();
      ScriptOps.selectHatBlock("start-as-clone");
      settleModalDialog("OK");
      assertFocus("script-code", 1);
      cy.realType("# HELLO");
      eventHandlerCodeShouldEqual(1, "# HELLO");
      cy.get(".toast-body")
        .should("have.length", 1)
        .then(() => {
          gatedDelay.release();
          assertNoToasts();
        });
    });
  });
});
