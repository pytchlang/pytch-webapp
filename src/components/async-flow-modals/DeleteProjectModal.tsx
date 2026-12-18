import { Trans, useTranslation } from "react-i18next";
import {useFlowActions, useFlowState } from "../../model";
import { GenericConfirmActionModal } from "./GenericConfirmActionModal";
import { asyncFlowModal } from "./utils";
import {focusOrBlurElementFun, isInteractable, settleFunctions} from "../../model/user-interactions/async-user-flow";
import {submitOnEnterKeyFun} from "../../utils";
import React, {ChangeEvent} from "react";
import Modal from "react-bootstrap/esm/Modal";
import Form from "react-bootstrap/esm/Form";
import Button from "react-bootstrap/esm/Button";

export const DeleteProjectModal = () => {
  const { t } = useTranslation("projects");
  const fsmState = useFlowState((f) => f.deleteProjectFlow.fsmState);
  const isSubmittable = useFlowState((f) => f.deleteProjectFlow.isSubmittable);
  const { setDeleteCloudProject } = useFlowActions((f) => f.deleteProjectFlow);
  const { t: tCommon } = useTranslation("common");

  return asyncFlowModal(fsmState, (activeFsmState) => {
    const { name, dto } = activeFsmState.runState;
    console.log("dto?", dto);

    if (dto !== undefined) {
            const settle = settleFunctions(true, activeFsmState);

            const handleKeyPress = submitOnEnterKeyFun(settle.submit, true);

            const handleChange = (evt: ChangeEvent<HTMLInputElement>) => {
                setDeleteCloudProject(evt.target.checked);
            };

            // onChange= set "user has modified suggestion" bit?

            return (
                <Modal
                    className="RenameProjectModal"
                    show={true}
                    onHide={settle.cancel}
                    animation={false}
                    centered
                >
                    <Modal.Header closeButton={isInteractable(activeFsmState)}>
                        <Modal.Title>
                            {t("delete.title")}
                        </Modal.Title>
                    </Modal.Header>
                    <Modal.Body>
                        <Trans i18nKey="delete.body" ns="projects" values={{ name }} />
                        <Form>
                            <Form.Check
                                // type="check"
                                label={"Delete project from cloud"}
                                onChange={handleChange}
                                onKeyDown={handleKeyPress}
                                ref={focusOrBlurElementFun(fsmState)}
                            >
                            </Form.Check>
                        </Form>
                    </Modal.Body>
                    <Modal.Footer>
                        <Button
                            disabled={!isInteractable(activeFsmState)}
                            variant="secondary"
                            onClick={settle.cancel}
                        >
                            {tCommon("button.cancel")}
                        </Button>
                        <Button
                            disabled={!isSubmittable}
                            variant="primary"
                            onClick={settle.submit}
                        >
                            Delete
                        </Button>
                    </Modal.Footer>
                </Modal>
            );
    } else {
        return (
            <GenericConfirmActionModal
                activeFsmState={activeFsmState}
                headerContent={<p>{t("delete.title")}</p>}
                bodyContent={
                    <p>
                        <Trans i18nKey="delete.body" ns="projects" values={{ name }} />
                    </p>
                }
            />
        );
    }
  });
};
