import { defineConfig } from "vite";
import * as layout from "./src/layout-constants";

// Make the layout constants available to all SCSS code.  Our stylesheets
// use "@import", so variables declared at the top of each one are
// visible in the files it imports.
const layoutScssVariables = [
  `$width-breakpoint-sm: ${layout.widthBreakpointSm}px;`,
  `$width-breakpoint-md: ${layout.widthBreakpointMd}px;`,
  `$width-breakpoint-lg: ${layout.widthBreakpointLg}px;`,
  `$width-breakpoint-xl: ${layout.widthBreakpointXl}px;`,
  `$width-breakpoint-2xl: ${layout.widthBreakpoint2xl}px;`,
  `$max-ide-stage-display-width: ${layout.stageWidth}px;`,
  `$min-ide-stage-display-width: ${layout.minIDEStageWidth}px;`,
  `$canvas-border-width: ${layout.canvasBorderPx}px;`,
  `$stage-with-controls-padding: ${layout.stageWithControlsPaddingPx}px;`,
  `$panel-divider-border-width: ${layout.panelDividerBorderPx}px;`,
  `$activity-bar-width: ${layout.activityBarWidthRem}rem;`,
  `$help-sidebar-content-width: ${layout.helpSidebarContentWidthRem}rem;`,
  `$min-actor-properties-width: ${layout.minActorPropertiesWidthRem}rem;`,
].join("\n");

export default defineConfig({
  server: { port: 3000 },
  preview: { port: 3000 },
  build: {
    chunkSizeWarningLimit: 2500,
    rollupOptions: {
      onwarn(warning, warn) {
        if (warning.code === "MODULE_LEVEL_DIRECTIVE") return;
        warn(warning);
      },
    },
  },
  css: {
    preprocessorOptions: {
      scss: {
        // See https://github.com/twbs/bootstrap/issues/40962
        silenceDeprecations: ["color-functions", "global-builtin", "import"],
        additionalData: layoutScssVariables,
      },
    },
  },
});
