import React, { useId } from "react";
import { useTranslation } from "react-i18next";
import Button from "react-bootstrap/Button";
import Modal from "react-bootstrap/Modal";
import { mkRawSpec } from "../model/i18n/core-types";
import { ErrorMessageDisplay } from "./ErrorMessageDisplay";
import { useFocusOnMount } from "./hooks/use-focus-on-mount";

type TutorialLaunchFailureModalProps = {
  displayName: string;
  errorMessage: string;
  dismiss: () => void;
};

export const TutorialLaunchFailureModal: React.FC<
  TutorialLaunchFailureModalProps
> = ({ displayName, errorMessage, dismiss }) => {
  const { t } = useTranslation("errors");
  const { t: tCommon } = useTranslation("common");
  const titleId = useId();
  const introId = useId();
  const okButtonRef = useFocusOnMount<HTMLButtonElement>();

  return (
    <Modal
      className="TutorialLaunchFailureModal"
      aria-labelledby={titleId}
      aria-describedby={introId}
      show={true}
      onHide={dismiss}
      animation={false}
      centered
    >
      <Modal.Header>
        <Modal.Title id={titleId}>
          {t("launch-tutorial-failure.title")}
        </Modal.Title>
      </Modal.Header>
      <Modal.Body>
        <p id={introId}>
          {t("launch-tutorial-failure.intro", { replace: { displayName } })}
        </p>
        <ErrorMessageDisplay errorSpec={mkRawSpec(errorMessage)} />
      </Modal.Body>
      <Modal.Footer>
        <Button ref={okButtonRef} onClick={dismiss}>
          {tCommon("button.ok")}
        </Button>
      </Modal.Footer>
    </Modal>
  );
};
