import React, { useId } from "react";
import { useTranslation } from "react-i18next";
import { Button } from "react-bootstrap";
import Modal from "react-bootstrap/Modal";
import { ErrorMessageDisplay } from "../ErrorMessageDisplay";
import { useFocusOnMount } from "../hooks/use-focus-on-mount";
import { mkRawSpec } from "../../model/i18n/core-types";

type GenericErrorModalProps = {
  message: string;
  onAck: () => void;
};

export const GenericErrorModal: React.FC<GenericErrorModalProps> = ({
  message,
  onAck,
}) => {
  const { t } = useTranslation("errors");
  const { t: tCommon } = useTranslation("common");
  const titleId = useId();
  const messageId = useId();
  const okButtonRef = useFocusOnMount<HTMLButtonElement>();
  return (
    <Modal
      className="GenericErrorModal"
      aria-labelledby={titleId}
      aria-describedby={messageId}
      show={true}
      onHide={onAck}
      animation={false}
      centered
    >
      <Modal.Header>
        <Modal.Title id={titleId}>{t("unexpected.title")}</Modal.Title>
      </Modal.Header>
      <Modal.Body>
        <div id={messageId}>
          <ErrorMessageDisplay errorSpec={mkRawSpec(message)} />
        </div>
        <div className="d-flex justify-content-end">
          <Button ref={okButtonRef} onClick={onAck}>
            {tCommon("button.ok")}
          </Button>
        </div>
      </Modal.Body>
    </Modal>
  );
};
