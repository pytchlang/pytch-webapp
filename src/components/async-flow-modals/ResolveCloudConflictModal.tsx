import React, {ChangeEvent} from "react";
import {useTranslation} from "react-i18next";
import Form from "react-bootstrap/Form";
import Modal from "react-bootstrap/Modal";
import Button from "react-bootstrap/Button";
import {submitOnEnterKeyFun} from "../../utils";
import {asyncFlowModal} from "./utils";
import {isInteractable, settleFunctions,} from "../../model/user-interactions/async-user-flow";
import {useFlowActions, useFlowState, useRunFlow} from "../../model";
import {useLocation, useNavigate} from "react-router-dom";
import {pathWithinApp} from "../../env-utils";
import {useStoreState} from "../../store";
import {format, formatDistanceToNow} from "date-fns";
import {Col, Container, Row} from "react-bootstrap";
import {ConflictResolutionStrategyKind} from "../../model/user-interactions/resolve-cloud-conflict";

export const ResolveCloudConflictModal = () => {
  const { t } = useTranslation("projects");
  const { t: tCommon } = useTranslation("common");
  const { fsmState, isSubmittable } = useFlowState((f) => f.resolveCloudConflictFlow);
  const { setStrategyKind } = useFlowActions((f) => f.resolveCloudConflictFlow);
  const createProject = useRunFlow((f) => f.createProjectFromCloudFlow);
  const cloudUserId = useStoreState((state) => state.cloudUser.id);

  return asyncFlowModal(fsmState, (activeFsmState) => {
    const { cloudProject, localProject, strategyKind } = activeFsmState.runState;
    const settle = settleFunctions(isSubmittable, activeFsmState);

    const handleKeyPress = submitOnEnterKeyFun(settle.submit, isSubmittable);

    const handleChange = (evt: ChangeEvent<HTMLSelectElement>) => {
      setStrategyKind(evt.target.value);
    };
    const cloudMTime = new Date(cloudProject.updated_at);
    const cloudAbsTimestamp = format(cloudMTime, "PPpp");
    const cloudRelTimestamp = formatDistanceToNow(cloudMTime, { addSuffix: true });

    const localMTime = localProject.summary.mtime;
    const localAbsTimestamp = format(localMTime, "PPpp");
    const localRelTimestamp = formatDistanceToNow(localMTime, { addSuffix: true });

    return (
        <Modal
        className="resolveCloudConflictModal"
        show={true}
        onHide={settle.cancel}
        animation={false}
        centered
      >
        <Modal.Header closeButton={isInteractable(activeFsmState)}>
          <Modal.Title>
            Resolve Cloud Conflict
          </Modal.Title>
        </Modal.Header>
        <Modal.Body>
          It appears that this cloud project was updated since you last opened it in this browser.
          This can happen when you have signed in and saved this project on another device or browser.
          <br/>
          <br/>
          Would you like to download the latest version of this project from the cloud or would you like to continue
          working from the version that is currently saved in this browser?
          <br/>
          <br/>
          <Container>
            <Row>
              <Col>
                <p>
                  <b>Cloud version:</b> Last updated { cloudAbsTimestamp } ({ cloudRelTimestamp })
                </p>
              </Col>
              <Col>
                <p>
                  <b>Local version:</b> Last updated { localAbsTimestamp } ({ localRelTimestamp })
                </p>
              </Col>
            </Row>
          </Container>
          <Form.Select defaultValue={-1}
                       onChange={handleChange}
          >
            <option value={"not-chosen-yet" satisfies ConflictResolutionStrategyKind} disabled={true}>Choose an option</option>
            <option
                value={"create-new" satisfies ConflictResolutionStrategyKind}
            >
              Create new project from cloud version
            </option>
            <option
                value={"continue-local" satisfies ConflictResolutionStrategyKind}
            >
              Continue working on local version
            </option>
          </Form.Select>
        </Modal.Body>
        <Modal.Footer>
          <Button
            disabled={!isInteractable(activeFsmState)}
            variant="primary"
            onClick={settle.cancel}
          >
            {tCommon("button.cancel")}
          </Button>
          <Button
            disabled={!isSubmittable}
            variant="primary"
            onClick={() => {
              settle.submit();

              }
            }
          >
            {t("resolve.button.open")}
          </Button>
        </Modal.Footer>
      </Modal>
    );
  });
};
