import React, {ChangeEvent} from "react";
import {useTranslation} from "react-i18next";
import Form from "react-bootstrap/Form";
import Modal from "react-bootstrap/Modal";
import Button from "react-bootstrap/Button";
import {submitOnEnterKeyFun} from "../../utils";
import {asyncFlowModal} from "./utils";
import {isInteractable, settleFunctions,} from "../../model/user-interactions/async-user-flow";
import {useFlowActions, useFlowState} from "../../model";
import {ProjectVisibility} from "../../model/cloud-storage";

export const ChangeProjectVisibilityModal = () => {
  const { t } = useTranslation("projects");
  const { t: tCommon } = useTranslation("common");
  const { fsmState, isSubmittable } = useFlowState((f) => f.changeProjectVisibilityFlow);
  const { setNewCloudProjectVisibility } = useFlowActions((f) => f.changeProjectVisibilityFlow);

  return asyncFlowModal(fsmState, (activeFsmState) => {
    const { cloudProjectId, projectName, cloudProjectVisibility } = activeFsmState.runState;
    const settle = settleFunctions(isSubmittable, activeFsmState);

    const handleKeyPress = submitOnEnterKeyFun(settle.submit, isSubmittable);

    const handleChange = (evt: ChangeEvent<HTMLSelectElement>) => {
      console.log("changing project visibility to", evt.target.value);
      setNewCloudProjectVisibility(Number(evt.target.value) as ProjectVisibility);
    };

    // onChange= set "user has modified suggestion" bit?

    console.log("current visibility:", cloudProjectVisibility)

    return (
      <Modal
        className="publishProjectModal"
        show={true}
        onHide={settle.cancel}
        animation={false}
        centered
      >
        <Modal.Header closeButton={isInteractable(activeFsmState)}>
          <Modal.Title>
            {t("publish.title", { replace: { projectName } })}
          </Modal.Title>
        </Modal.Header>
        <Modal.Body>
          Update the visiblity of your project.
          <br/>
          <ul>
            <li><b>Private:</b> only visible to your account and Pytch administrators</li>
            <li><b>Unlisted:</b> only visible with a link and cannot be found on your profile page</li>
            <li><b>Public:</b> visible to anyone with or without a Pytch account</li>
          </ul>
          <Form.Select defaultValue={cloudProjectVisibility}
                       onChange={handleChange}
          >
            <option
                value={ProjectVisibility.PUBLIC}
                disabled={cloudProjectVisibility === ProjectVisibility.PUBLIC}
            >
              Public
            </option>
            <option
                value={ProjectVisibility.UNLISTED}
                disabled={cloudProjectVisibility === ProjectVisibility.UNLISTED}
            >
              Unlisted
            </option>
            <option
                value={ProjectVisibility.PRIVATE}
                disabled={cloudProjectVisibility === ProjectVisibility.PRIVATE}
            >
              Private
            </option>
          </Form.Select>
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
            {t("publish.button.save")}
          </Button>
        </Modal.Footer>
      </Modal>
    );
  });
};
