import React from "react";
import { useFlowState } from "../../model";
import { assertNever } from "../../utils";
import { TutorialLaunchFailureModal } from "../TutorialLaunchFailureModal";
import { GenericWorkingModal } from "./GenericWorkingModal";
import { asyncFlowModal } from "./utils";

export const CreateProjectFromTutorialModal = () => {
  const fsmState = useFlowState(
    (f) => f.createProjectFromTutorialFlow.fsmState
  );

  return asyncFlowModal(fsmState, (activeState) => {
    switch (activeState.kind) {
      case "awaiting-ack-of-notification": {
        if (activeState.outcomeNub.kind === "success") {
          throw new Error("should not be notifying if successful");
        }

        return (
          <TutorialLaunchFailureModal
            displayName={activeState.runState.displayName}
            errorMessage={activeState.outcomeNub.errorMessage}
            dismiss={activeState.userAck}
          />
        );
      }

      case "interacting":
      case "attempting":
        return <GenericWorkingModal />;

      default:
        return assertNever(activeState);
    }
  });
};
