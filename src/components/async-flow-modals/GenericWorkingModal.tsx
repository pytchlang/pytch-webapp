import React, { useId } from "react";
import { useTranslation } from "react-i18next";
import Modal from "react-bootstrap/Modal";
import { GenericWorkingSpinner } from "../Junior/GenericWorkingSpinner";

export const GenericWorkingModal = () => {
  const { t } = useTranslation("common");
  const titleId = useId();
  return (
    <Modal
      className="GenericWorkingModal"
      aria-labelledby={titleId}
      show={true}
      animation={false}
      centered
    >
      <Modal.Header>
        <Modal.Title id={titleId}>{t("working.title")}</Modal.Title>
      </Modal.Header>
      <Modal.Body>
        <GenericWorkingSpinner />
      </Modal.Body>
    </Modal>
  );
};
