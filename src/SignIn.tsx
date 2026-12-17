import {NavBanner} from "./components/NavBanner";
import {Button, Col, Container, Row} from "react-bootstrap";
import Form from "react-bootstrap/Form";
import {useNavigate} from "react-router-dom";
import {FormEvent} from "react";
import {envVarOrFail} from "./env-utils";

export default function SignUp() {
    const navigate = useNavigate();

    async function handleSignIn(e: FormEvent<HTMLFormElement>) {
        e.preventDefault();
        console.log("signing in");
        const formInputControlElements: HTMLFormControlsCollection = e.currentTarget.elements;

        let formData = new FormData();
        formData.append('username', (formInputControlElements.namedItem("username") as HTMLInputElement).value);
        formData.append('email', (formInputControlElements.namedItem("email") as HTMLInputElement).value);
        formData.append('password', (formInputControlElements.namedItem("password") as HTMLInputElement).value);

        fetch(`${envVarOrFail("BACKEND_URL")}/api/sign-in`, {
            method: "POST",
            body: formData
        } as RequestInit)
        .then(res => {
            if (res.ok) {
                return res.json();
            }
            else {
                throw new Error("Could not sign in");
            }
        })
        .then(json => {
            localStorage.setItem("token", json.access_token);
            navigate("/profile");
        })
        .catch(err => {
            console.error(err);
        })
    }

    return (
        <>
            <NavBanner />
            <Container className={"m-5"}>
                <Row>
                    <h1>Sign In</h1>
                </Row>
                <Form onSubmit={handleSignIn}>
                    <Row>
                        <Form.Group as={Col} xs={12} className="my-3" controlId="formBasicEmail">
                            <Form.Label>Username</Form.Label>
                            <Form.Control
                                required
                                type="username"
                                placeholder="Enter username"
                                name="username"
                            />
                            <Form.Control.Feedback type="invalid">
                                Please submit a username.
                            </Form.Control.Feedback>
                            <Form.Control.Feedback>Looks good!</Form.Control.Feedback>
                        </Form.Group>

                        <Form.Group as={Col} xs={12} className="my-3" controlId="formBasicEmail">
                            <Form.Label>Email address</Form.Label>
                            <Form.Control
                                required
                                type="email"
                                placeholder="Enter email"
                                name="email"
                            />
                            <Form.Control.Feedback type="invalid">
                                Please submit an email address.
                            </Form.Control.Feedback>
                            <Form.Control.Feedback>Looks good!</Form.Control.Feedback>
                            <Form.Text className="text-muted">
                                We'll never share your email with anyone else.
                            </Form.Text>
                        </Form.Group>

                        <Form.Group as={Col} sm={12} className="mb-3" controlId="formBasicPassword">
                            <Form.Label>Password</Form.Label>
                            <Form.Control
                                type="password"
                                placeholder="Password"
                                name="password"
                            />
                        </Form.Group>
                        <Form.Group className="mb-3" controlId="formBasicCheckbox">
                            <Form.Check type="checkbox" label="Check me out" />
                        </Form.Group>
                        <Button variant="primary" type={"submit"}>
                            Sign In
                        </Button>
                    </Row>
                </Form>
            </Container>
        </>
    )
}