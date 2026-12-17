import {Button, Col, Container, Row} from "react-bootstrap";
import Form from "react-bootstrap/Form";
import {useNavigate} from "react-router-dom";
import React, {useEffect, useState} from "react";
import {getUserProfile, signOutUser} from "../../model/cloud-storage";
import {useTranslation} from "react-i18next";

export default function ChangeEmail() {

    const { t } = useTranslation("tutorials");

    return (
        <Container>
            <Row>
                <Col>
                    <h1>Change E-Mail</h1>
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
            </Row>
        </Container>

    )
}