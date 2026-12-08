import {
  kMaxIDEStageWidth,
  kMinIDEStageWidth,
  kStageWithControlsPadding,
  setStageWidthViaViewport,
  viewportWidthForStageWidth,
  getActivityBarTab,
} from "./utils";

context("Stage size in IDE layout", () => {
  beforeEach(() => {
    cy.pytchExactlyOneProject();
  });

  const stageWidthShouldEqual = (expWidth: number) =>
    cy.get("#pytch-canvas").should("have.attr", "width", `${expWidth}`);

  const activityTab = (tab: string) =>
    cy.get(`button[data-activity-bar-tab="${tab}"]`);

  const collapseActivityContent = () => {
    getActivityBarTab("helpsidebar").click();
    cy.get(".ActivityContent").should("not.exist");
  };

  // A stage width strictly between the min and max.
  const midStageWidth = 400;

  it("follows viewport width with activity content collapsed", () => {
    collapseActivityContent();

    const minViewportWd = viewportWidthForStageWidth(
      kMinIDEStageWidth,
      "collapsed"
    );
    cy.viewport(minViewportWd - 50, 960);
    stageWidthShouldEqual(kMinIDEStageWidth);

    setStageWidthViaViewport(midStageWidth, "collapsed");

    const maxViewportWd = viewportWidthForStageWidth(
      kMaxIDEStageWidth,
      "collapsed"
    );
    cy.viewport(maxViewportWd + 50, 960);
    stageWidthShouldEqual(kMaxIDEStageWidth);
  });

  it("follows activity content expanding and collapsing", () => {
    // Initially, the help sidebar is expanded.
    setStageWidthViaViewport(midStageWidth, "sidebar");

    // The viewport is wide enough for a full-size stage once the
    // activity content is collapsed.
    collapseActivityContent();
    stageWidthShouldEqual(kMaxIDEStageWidth);

    getActivityBarTab("keynavhelp").click();
    cy.get(".KeyNavHelpSidebar");
    stageWidthShouldEqual(midStageWidth);

    getActivityBarTab("i18n").click();
    cy.get(".LanguageChooser");
    stageWidthShouldEqual(midStageWidth);
  });

  it("loads at short viewport without ResizeObserver error", () => {
    // Before the stage is first sized, it is wider than its column.  If
    // that made the page scrollable, then a horizontal scrollbar would
    // shorten the page below the min height of the IDE's <main> (40rem
    // = 640px), bringing a vertical scrollbar, which narrows the stage
    // column.  Sizing the stage would then remove both scrollbars, all
    // within one round of resize notifications, which is an error.
    // Cypress fails the test on such an uncaught error.
    //
    // This can only happen for viewport heights from 640px up to (but
    // not including) 640px plus the scrollbar width (15px in Chrome).
    // Below that band, <main> always overflows, so the vertical
    // scrollbar is always present; above it, the page is still tall
    // enough with a horizontal scrollbar.  So use a height in the band.
    cy.viewport(viewportWidthForStageWidth(midStageWidth, "sidebar"), 640);
    cy.reload();
    stageWidthShouldEqual(midStageWidth);
  });

  it("follows viewport width changed while full screen", () => {
    cy.get(".StageControls .full-screen").click();
    cy.viewport(viewportWidthForStageWidth(midStageWidth, "sidebar"), 960);
    cy.get(".leave-full-screen").click();
    stageWidthShouldEqual(midStageWidth);
  });

  it("never paints stage at old size after resize", () => {
    // Initially, the help sidebar is expanded.
    const minViewportWd = viewportWidthForStageWidth(
      kMinIDEStageWidth,
      "sidebar"
    );
    const maxViewportWd = viewportWidthForStageWidth(
      kMaxIDEStageWidth,
      "sidebar"
    );

    cy.viewport(maxViewportWd, 960);
    stageWidthShouldEqual(kMaxIDEStageWidth);

    // Within a frame, the browser does layout, then calls ResizeObserver
    // callbacks, then paints.  An observer created after the app's own
    // one is called after it, so sees the layout which will be painted.
    // Count the times the stage then does not fill its column, allowing
    // for sub-pixel layout.
    const nMismatches = { tooWide: 0, tooNarrow: 0 };
    cy.window().then((window) => {
      const doc = window.document;
      const column = doc.querySelector(".StageAndActorsOrAssets")!;
      const stageWithControls =
        doc.querySelector<HTMLElement>(".StageWithControls")!;
      const canvas = doc.querySelector("#pytch-canvas")!;
      const observer = new window.ResizeObserver(() => {
        const availableWd =
          stageWithControls.clientWidth - 2 * kStageWithControlsPadding;
        const usedWd = canvas.getBoundingClientRect().width;
        if (usedWd > availableWd + 0.5) {
          nMismatches.tooWide += 1;
        }
        if (usedWd < availableWd - 0.5) {
          nMismatches.tooNarrow += 1;
        }
      });
      observer.observe(column);
    });

    // Sweep across the range of viewport widths over which the stage
    // width changes, and back.  Wait between changes, otherwise the
    // browser does not lay out each width.
    const step = 25;
    for (let width = maxViewportWd; width >= minViewportWd; width -= step) {
      cy.viewport(width, 960).wait(30);
    }
    for (let width = minViewportWd; width <= maxViewportWd; width += step) {
      cy.viewport(width, 960).wait(30);
    }

    cy.wrap(nMismatches).should("deep.equal", { tooWide: 0, tooNarrow: 0 });
  });
});
