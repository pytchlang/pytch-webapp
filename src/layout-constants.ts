// Layout constants needed by both TypeScript and SCSS code.  These are
// the single source of truth: vite.config.mts passes them to SCSS as
// variables (see there for the variable names).
//
// This file must not import anything, so that vite.config.mts can
// import it.

// Breakpoints for viewport width, as used by Tailwind.
export const widthBreakpointSm = 640;
export const widthBreakpointMd = 768;
export const widthBreakpointLg = 1024;
export const widthBreakpointXl = 1280;
export const widthBreakpoint2xl = 1536;

/** Natural width of the stage, which is also the max width of the
 * stage in the IDE layout. */
export const stageWidth = 480;

/** Natural height of the stage. */
export const stageHeight = 360;

/** Min width of the stage in the IDE layout. */
export const minIDEStageWidth = 320;

export const canvasBorderPx = 1;
export const stageWithControlsPaddingPx = 6;
export const panelDividerBorderPx = 1;

export const activityBarWidthRem = 2.75;
export const helpSidebarContentWidthRem = 28;

/** Min width of the code editor column. */
export const minActorPropertiesWidthRem = 32;
