import {NavBanner} from "../NavBanner";
import {Button, Col, Container, Row, Spinner} from "react-bootstrap";
import React, {useEffect} from "react";
import {api, cloudUser, CloudUserId, UserRole} from "../../model/cloud-storage";
import {useTranslation} from "react-i18next";
import CloudSidemenu from "./CloudSidemenu";
import {ProjectDto, ProjectId} from "../../model/project-core";
import {CloudProjectCard} from "./CloudProjectCard";
import ManageStudents from "./ManageStudents";
import EditProfile from "./EditProfile";
import ChangeEmail from "./ChangeEmail";
import ChangePassword from "./ChangePassword";
import {useStoreState} from "../../store";
import {useStoreActions} from "easy-peasy";
import {useParams} from "react-router-dom";
import {FontAwesomeIcon} from "@fortawesome/react-fontawesome";
import {Link} from "../LinkWithinApp";

interface ProfileProps {
    showPublicProjects?: boolean,
    showManagedStudents?: boolean,
    showEditProfile?: boolean,
    showChangeEmail?: boolean,
    showChangePassword?: boolean,
    onlyShowPublic?: boolean
}

export default function Profile({showPublicProjects, showManagedStudents, showEditProfile, showChangeEmail, showChangePassword, onlyShowPublic}: ProfileProps) {
    // const focusContext = useFocusContext("cloud-profile");
    const {userId}  = useParams();
    const cloudUserDto = useStoreState(
        (state) => state.cloudUser.dto
    )
    console.log("param", userId);

    const userProfile = userId !== undefined ?
        useStoreState(
            (state) => state.cloudUser.anyDto
        )
        :
        useStoreState(
            (state) => state.cloudUser.dto
        )
    ;

    const userProjects = userId === undefined ?
        useStoreState(
            (state) => state.cloudUser.projects
        )
        :
        useStoreState(
            (state) => state.cloudUser.anyProjects
        )
    ;

    const loadUser = useStoreActions(
        (actions) => actions.cloudUser.loadUser
    );

    const loadAnyUser = useStoreActions(
        (actions) => actions.cloudUser.loadAnyUser
    );

    const { t } = useTranslation("tutorials");

    useEffect(() => {
        if (userId !== undefined && userId !== cloudUser.dto?.id) {
            loadAnyUser(userId);
        } else {
            loadUser();
        }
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
                                            {!userProfile?.email || (<p>E-Mail: {userProfile?.email}</p>)}
                                            {!userProfile?.role || (<p>Role: {UserRole[userProfile?.role]}</p>)}
                                            <p>Created at: {new Date(userProfile?.created_at).toUTCString()}</p>
                                            {
                                                showPublicProjects &&
                                                <>
                                                    <Button><FontAwesomeIcon icon={"clipboard"} /></Button>
                                                    <Link to={`/user/${cloudUserDto?.id}`} onClick={loadUser}>Public profile</Link>
                                                </>
                                            }
                                        </div>
                                    )
                        }
                    </Col>
                    <Col>
                        <h2>
                            Published Projects {
                            userProjects !== undefined &&
                            userProjects !== null &&
                            userProjects.filter(p => p.visibility == 0).length > 0 ?
                                <span style={{fontSize: 16}}>{userProjects.filter(p => p.visibility == 0).length}</span>
                                : undefined
                            }
                        </h2>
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
                                    userProjects.filter(p => p.visibility === 0).length > 0 ?
                                        (
                                            <Container>
                                                <Row>
                                                    {
                                                        userProjects?.filter((p: ProjectDto) => p.visibility === 0).map(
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
                    {
                        (
                            showManagedStudents ||
                            showEditProfile ||
                            showChangeEmail ||
                            showChangePassword ||
                            showPublicProjects
                        )
                        &&
                        <Col xs={12} md={3} lg={2}>
                            {
                                userId === undefined ?
                                    <CloudSidemenu userProfile={userProfile}/>
                                    : undefined
                            }
                        </Col>
                    }
                    <Col>
                        {(showPublicProjects || onlyShowPublic) && <PublicProjects />}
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