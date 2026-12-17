import {NavBanner} from "../NavBanner";
import {Button, Col, Container, Row} from "react-bootstrap";
import Form from "react-bootstrap/Form";
import {Link, useNavigate} from "react-router-dom";
import React, {useEffect, useState} from "react";
import {signOutUser} from "../../model/cloud-storage";
import {useStoreActions, useStoreState} from "../../store";
import {useTranslation} from "react-i18next";
import Modal from 'react-bootstrap/Modal';

export default function Settings() {

  const createProject = useStoreActions(
      (actions) => actions.demoFromZipfileURL.createProject
  );

    const navigate = useNavigate();
    const demoState = useStoreState((state) => state.demoFromZipfileURL.state);
    const { t } = useTranslation("tutorials");

    useEffect(() => {
        switch (demoState.state) {
            case "proposing":
            case "creating":
                createProject();
        }
    }, [demoState.state]);

    const [show, setShow] = useState(false);

    const handleClose = () => setShow(false);

    return (
      <>
        <NavBanner />

        <Container className={"mx-auto mt-5"}>
          <Row>
              <Col xs={2}>
                  <ul>
                      <li><Link to={"/profile"}>Profile</Link></li>
                      <li><Link to={"/manage-students"}>Manage students</Link></li>
                      <li><Link to={"/settings"} style={{fontWeight: "bold"}}>Settings</Link></li>
                  </ul>
              </Col>

            <Col>
                <Modal show={show} onHide={handleClose}>
                    <Modal.Header closeButton>
                        <Modal.Title>Modal heading</Modal.Title>
                    </Modal.Header>
                    <Modal.Body>Woohoo, you are reading this text in a modal!</Modal.Body>
                    <Modal.Footer>
                        <Button variant="secondary" onClick={handleClose}>
                            Close
                        </Button>
                        <Button variant="primary" onClick={handleClose}>
                            Save Changes
                        </Button>
                    </Modal.Footer>
                </Modal>
                <Container>
                    <Row>
                        <Col xs={12}>
                            <h1>Settings</h1>
                        </Col>
                        <Col xs={12}>
                            <h2>Edit Profile</h2>
                            <Form className={"bg-white rounded-3 p-4"}>
                                <Form.Group controlId="formGroupEmail" className={"mt-3"}>
                                    <Form.Label>Profile Photo</Form.Label>
                                    <Form.Control type="file" />
                                </Form.Group>
                                <Form.Group controlId="formGroupEmail" className={"mt-3"}>
                                    <Form.Label>Cover</Form.Label>
                                    <Form.Control type="file" />
                                </Form.Group>
                                <Form.Group controlId="formGroupEmail" className={"mt-3"}>
                                    <Form.Label>Username</Form.Label>
                                    <Form.Control type="text" placeholder="Username" />
                                </Form.Group>
                                <Button className={"w-100 mt-4"}>Save changes</Button>
                            </Form>
                        </Col>
                        <Col xs={12}>
                            <h2>Change E-Mail</h2>
                            <Form className={"bg-white rounded-3 p-4"}>
                                <Form.Group controlId="formGroupPassword" className={"mt-3"}>
                                    <Form.Label>Password</Form.Label>
                                    <Form.Control type="password" placeholder="Password" />
                                </Form.Group>
                                <Form.Group controlId="formGroupNewEmail" className={"mt-3"}>
                                    <Form.Label>New E-Mail</Form.Label>
                                    <Form.Control type="email" placeholder="Enter new email" />
                                </Form.Group>
                                <Button type={"submit"} className={"mt-3 w-100 py-3"}>Send verification code</Button>
                            </Form>
                        </Col>
                        <Col xs={12}>
                            <h2>Change Password</h2>
                            <Form className={"bg-white rounded-3 p-4"}>
                                <Form.Group controlId="formGroupPassword">
                                    <Form.Label>Old Password</Form.Label>
                                    <Form.Control type="password" placeholder="Password" />
                                </Form.Group>
                                <Form.Group controlId="formGroupPassword" className={"mt-3"}>
                                    <Form.Label>New Password</Form.Label>
                                    <Form.Control type="password" placeholder="Password" />
                                </Form.Group>
                                <Form.Group controlId="formGroupPassword" className={"mt-3"}>
                                    <Form.Label>Confirm New Password</Form.Label>
                                    <Form.Control type="password" placeholder="Password" />
                                </Form.Group>
                                <Button type={"submit"} className={"mt-3 w-100 py-3"}>Change Password</Button>
                            </Form>
                        </Col>
                    </Row>
                </Container>
            </Col>

          </Row>
            <Row>
                <Button onClick={() => {
                    signOutUser();
                    navigate("/");
                }}>Sign out</Button>
            </Row>
        </Container>
      </>
  )
}