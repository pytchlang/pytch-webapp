import React, { useId } from "react";
import { useTranslation } from "react-i18next";
import Button from "react-bootstrap/Button";
import Modal from "react-bootstrap/Modal";
import { asyncFlowModal } from "./utils";
import { settleFunctions } from "../../model/user-interactions/async-user-flow";
import { useFlowState } from "../../model";
import { useFocusOnMount } from "../hooks/use-focus-on-mount";

type ContentProps = {
  hostname: string;
  cancel: () => void;
  submit: () => void;
};

// Separate component so it can use hooks.
const ExternalSiteUnavailableModalContent: React.FC<ContentProps> = ({
  hostname,
  cancel,
  submit,
}) => {
  const { t } = useTranslation("errors");
  const { t: tCommon } = useTranslation("common");
  const titleId = useId();
  const introId = useId();
  const okButtonRef = useFocusOnMount<HTMLButtonElement>();

  return (
    <Modal
      className="ExternalSiteUnavailableModal"
      aria-labelledby={titleId}
      aria-describedby={introId}
      show={true}
      onHide={cancel}
      animation={false}
      centered
    >
      <Modal.Header>
        <Modal.Title id={titleId}>
          {t("external-site-unavailable.title")}
        </Modal.Title>
      </Modal.Header>
      <Modal.Body>
        <p id={introId}>
          {t("external-site-unavailable.intro", { replace: { hostname } })}
        </p>
      </Modal.Body>
      <Modal.Footer>
        <Button ref={okButtonRef} onClick={submit}>
          {tCommon("button.ok")}
        </Button>
      </Modal.Footer>
    </Modal>
  );
};

export const ExternalSiteUnavailableModal = () => {
  const { fsmState, isSubmittable } = useFlowState(
    (f) => f.externalSiteUnavailableFlow
  );

  return asyncFlowModal(fsmState, (activeFsmState) => {
    const { hostname } = activeFsmState.runState;
    const settle = settleFunctions(isSubmittable, activeFsmState);
    return (
      <ExternalSiteUnavailableModalContent
        hostname={hostname}
        cancel={settle.cancel}
        submit={settle.submit}
      />
    );
  });
};
