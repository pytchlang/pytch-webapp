import { RefObject, useEffect } from "react";
import { useStoreActions } from "../../store";
import { canvasBorderPx } from "../../constants";

/** Keep the stage display width in step with the width of the given
 * probe element, which must span the width available for the stage
 * (including its border) in the IDE layout.  The CSS grid decides that
 * width (see `$stage-column-track` in pytch-variables.scss),
 * independently of the stage's own size, so the stage fills whatever
 * width the layout gives it.  Do nothing if not `enabled`.
 *
 * The probe's size must not depend on the stage's size, e.g., it can
 * have zero height.  Then resizing the stage within the
 * `ResizeObserver` callback does not change the probe's size, so we can
 * do so without causing a "ResizeObserver loop" error.  React applies
 * the resulting store update in a microtask, which runs as soon as the
 * callback returns, before the browser paints.  So the browser never
 * paints a frame with the stage at its old size in a column of the new
 * width. */
export const useStageWidthFromLayout = (
  probeRef: RefObject<HTMLElement | null>,
  enabled: boolean
) => {
  const setStageDisplayWidth = useStoreActions(
    (actions) => actions.ideLayout.setStageDisplayWidth
  );

  useEffect(() => {
    const probe = probeRef.current;
    if (!enabled || probe == null) {
      return;
    }

    let lastWidth: number | null = null;

    const observer = new ResizeObserver((entries) => {
      const entry = entries[entries.length - 1];
      const width = Math.floor(entry.contentRect.width) - 2 * canvasBorderPx;
      if (width !== lastWidth) {
        lastWidth = width;
        setStageDisplayWidth(width);
      }
    });

    observer.observe(probe);

    return () => observer.disconnect();
  }, [probeRef, enabled, setStageDisplayWidth]);
};
