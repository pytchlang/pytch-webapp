import {NavBanner} from "../NavBanner";
import {Col, Container, Row, Spinner} from "react-bootstrap";
import React, {useEffect} from "react";
import {UserRole} from "../../model/cloud-storage";
import {useTranslation} from "react-i18next";
import CloudSidemenu from "./CloudSidemenu";
import {ProjectDto} from "../../model/project-core";
import {CloudProjectCard} from "./CloudProjectCard";
import ManageStudents from "./ManageStudents";
import EditProfile from "./EditProfile";
import ChangeEmail from "./ChangeEmail";
import ChangePassword from "./ChangePassword";
import {useStoreState} from "../../store";
import {useStoreActions} from "easy-peasy";

interface ProfileProps {
    showPublicProjects?: boolean,
    showManagedStudents?: boolean,
    showEditProfile?: boolean,
    showChangeEmail?: boolean,
    showChangePassword?: boolean
}

export default function Profile({showPublicProjects, showManagedStudents, showEditProfile, showChangeEmail, showChangePassword}: ProfileProps) {
    // const focusContext = useFocusContext("cloud-profile");

    const userProfile = useStoreState(
        (state) => state.cloudUser.dto
    )

    const userProjects = useStoreState(
        (state) => state.cloudUser.projects
    )

    const loadUser = useStoreActions(
        (actions) => actions.cloudUser.loadUser
    )

    const { t } = useTranslation("tutorials");

    useEffect(() => {
        loadUser()
    }, [])

    function PublicProjects() {
        return (
            <Container>
                <Row>
                    <Col xs={12}>
                        {
                            userProfile === undefined ?
                                (
                                    <Spinner/>
                                )
                                :
                                userProfile === null ?
                                    (
                                        <h1>Profile</h1>
                                    )
                                    :
                                    (
                                        <h1>{userProfile.username}</h1>
                                    )
                        }
                        {
                            userProfile === undefined ?
                                (
                                    <Spinner/>
                                )
                                :
                                userProfile === null ?
                                    (
                                        <p>Could not load profile.</p>
                                    )
                                    :
                                    (
                                        <div className={"bg-white p-3 rounded-3 mb-4"}>
                                            {userProfile?.email ? (<p>E-Mail: {userProfile?.email}</p>) : undefined}
                                            <p>Role: {UserRole[userProfile?.role]}</p>
                                            <p>Created at: {new Date(userProfile?.created_at).toUTCString()}</p>
                                        </div>
                                    )
                        }
                    </Col>
                    <Col>
                        <h2>Published Projects {userProjects !== undefined && userProjects !== null && userProjects.filter(p => p.status == 0).length > 0 ? <span style={{fontSize: 16}}>{userProjects.filter(p => p.status == 0).length}</span> : undefined}</h2>
                        {
                            userProjects === undefined ?
                                (
                                    <Spinner/>
                                )
                                :
                                userProjects === null ?
                                    (
                                        <p>Could not load user projects.</p>
                                    )
                                    :
                                    userProjects.filter(p => p.status == 0).length > 0 ?
                                        (
                                            <Container>
                                                <Row>
                                                    {
                                                        userProjects?.filter((p: ProjectDto) => p.status == 0).map(
                                                            (p: ProjectDto) => {
                                                                return (
                                                                    <Col xs={12} md={4} lg={4} xl={4} className={"mt-2"}>
                                                                        <CloudProjectCard
                                                                            listedProject={p}
                                                                        />
                                                                    </Col>
                                                                );
                                                            }
                                                        )
                                                    }
                                                </Row>
                                            </Container>
                                        )
                                        :
                                        (
                                            <p>No projects found.</p>
                                        )
                        }
                    </Col>
                </Row>
            </Container>)
    }

    return (
        <>
            <NavBanner />

            <Container className={"mx-auto mt-5"}>
                <Row>
                    <Col xs={12} md={3} lg={2}>
                        <CloudSidemenu userProfile={userProfile}/>
                    </Col>
                    <Col>
                        {showPublicProjects && <PublicProjects />}
                        {showManagedStudents && <ManageStudents />}
                        {showEditProfile && <EditProfile />}
                        {showChangeEmail && <ChangeEmail />}
                        {showChangePassword && <ChangePassword />}
                    </Col>
                </Row>
            </Container>
        </>
    )
}