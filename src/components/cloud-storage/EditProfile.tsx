import {Button, Col, Container, Row} from "react-bootstrap";
import Form from "react-bootstrap/Form";
import React, {useState} from "react";
import {useTranslation} from "react-i18next";
import Modal from 'react-bootstrap/Modal';

export default function EditProfile() {

    const { t } = useTranslation("tutorials");

    const [show, setShow] = useState(false);

    const handleClose = () => setShow(false);

    return (
        <>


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
                        <h1>Edit Profile</h1>
                    </Col>
                    <Col xs={12}>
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
                </Row>
            </Container>
        </>
    )
}