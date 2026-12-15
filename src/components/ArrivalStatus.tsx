import React from "react";
import { useStoreState } from "../store";
import { EmptyProps } from "../utils";

/** Live region telling screen-reader users when the IDE has opened.
 * Render this outside the router, so that it is already in the DOM when
 * its text changes; otherwise the change might not be announced. */
export const ArrivalStatus: React.FC<EmptyProps> = () => {
  const arrivalStatus = useStoreState((state) => state.ideLayout.arrivalStatus);
  return (
    <p className="ArrivalStatus visually-hidden" role="status">
      {arrivalStatus}
    </p>
  );
};
