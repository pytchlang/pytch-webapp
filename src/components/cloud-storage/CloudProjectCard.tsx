import React, {Dispatch, SetStateAction} from "react";
import {Button, Card, Col, Row} from "react-bootstrap";
import {useStoreActions, useStoreState} from "../../store";
import {ProjectDto, PytchProgramKindEnum} from "../../model/project-core";
import {api, CloudStatus, CloudUserId, ProjectVisibility, UserDto} from "../../model/cloud-storage";
import {faDownload, faEye, faFolder, faTrashCan} from "@fortawesome/free-solid-svg-icons";
import {getProgramKindIcon} from "../../model/discoverable-demos";
import {FontAwesomeIcon} from "@fortawesome/react-fontawesome";
import Dropdown from "react-bootstrap/esm/Dropdown";
import {useTranslation} from "react-i18next";
import {useRunFlow} from "../../model";
import {MtimeDisplay} from "../MtimeDisplay";
import {Link, useNavigate} from "react-router-dom";
import {pathWithinApp} from "../../env-utils";
import {IDisplayedProjectSummary} from "../../model/projects";
import {useFocusContext} from "../hooks/focus-steering";
import {PytchProgramKind} from "../../model/pytch-program-types";

type ListedProjectCardProps = {
    // getUserProjects: () => void,
    listedProject: ProjectDto,
    localAvailable?: Array<IDisplayedProjectSummary>
};

export const CloudProjectCard: React.FC<ListedProjectCardProps> = (
    {
        // getUserProjects,
        listedProject,
        localAvailable
    }
) => {

    // const focusContext = useFocusContext();
    const setUserProfile = useStoreActions(
        (actions) => actions.cloudUser.setDto
    );

    const getUserProjects = useStoreActions(
        (actions) => actions.cloudUser.setProjects
    )



    function handleDownloadProject(project: ProjectDto) {
        console.log("download project");

        api(`projects/${project.id}/download`, {
            method: "GET",
        })
            .then(res => {
                if (res !== undefined && res.ok) {
                    return res.blob();
                }
                else {
                    throw new Error("Could not get user profile data");
                }
            })
            .then(blob => {
                console.log("project zip", blob);
                const url = window.URL.createObjectURL(blob);
                window.location.assign(url);

                const link = document.createElement('a');
                link.href = url;
                link.setAttribute(
                    'download',
                    `${project.title}.zip`,
                );

                // Append to html link element page
                document.body.appendChild(link);

                // Start download
                link.click();

                // Clean up and remove the link
                link.parentNode?.removeChild(link);
            })
            .catch(err => {
                console.error(err);
                setUserProfile(null);
            })
    }

    const cloudUserId: CloudUserId = useStoreState((state) => state.cloudUser.id);
    const createProject = useRunFlow((f) => f.createProjectFromCloudFlow);
    const runChangeProjectVisibility = useRunFlow((f) => f.changeProjectVisibilityFlow);
    const runResolveCloudConflict = useRunFlow((f) => f.resolveCloudConflictFlow)
    const navigate = useNavigate();

    function handleOpenProject(cloudProject: ProjectDto) {
        const localProject: IDisplayedProjectSummary | undefined =
            localAvailable?.filter(
                (l: IDisplayedProjectSummary) =>
                    l.summary.cloudStatus?.kind === "cloud-stored" &&
                    l.summary.cloudStatus?.projectId === cloudProject.id)[0];

        if (
            localProject !== undefined &&
            localProject.summary.cloudStatus.kind === "cloud-stored" &&
            localProject.summary.cloudStatus.latestVersion === cloudProject.version
        ) {
            const localProjectStatus: CloudStatus = localProject.summary.cloudStatus;
            const linkTarget = `/ide/${localProject.summary.id}`;
            console.log("navigating to local project", linkTarget);
            navigate(pathWithinApp(linkTarget));

            console.log("local project version?", localProject.summary)
            if (
                localProjectStatus.kind === "cloud-stored"
                && localProjectStatus.latestVersion === cloudProject.version
                && cloudProject.version
            ) {
                const linkTarget = `/ide/${localProject.summary.id}`;
                console.log("navigating to local project", linkTarget);
                navigate(pathWithinApp(linkTarget));
            }
            else {
                console.debug("version conflict detected", localProject.summary.cloudStatus, cloudProject)
                // TODO: ask user if they want to continue with local version or cloud version
                runResolveCloudConflict({cloudProject: cloudProject, localProject: localProject})
                // TODO: remove cloud link from local version if user chooses to create new project from newer version
            }
        }
        else {
            createProject({cloudProjectId: cloudProject.id, cloudUserId: cloudUserId, cloudProjectVersion: cloudProject.version})
        }
    }
    const programKindIcon = getProgramKindIcon(PytchProgramKindEnum[listedProject.program_kind] as PytchProgramKind);
    const { t: tCommon } = useTranslation("common");
    const { t } = useTranslation("projects");

    // TODO: const focusContext = useFocusContext("my-projects-list");


    const onChangeProjectVisibility = () => {
        runChangeProjectVisibility(
            {
                cloudProjectId: listedProject.id,
                projectName: listedProject.title,
                oldCloudProjectVisibility: listedProject.status,
            }
        );
    };

    console.log("listed cloud project", listedProject);

    return (

            <Card
                className={"flex-row flex-wrap card project-card ProjectCard cloud-project-card"}
                tabIndex={0}
                data-demo-uuid={listedProject.id}
            >
                <Card.Header className={"p-0 w-100 bg-transparent border-0"}>
                    <div className={"pill-row w-100 p-3 m-0 d-flex justify-content-between"}>
                        <img src={programKindIcon.src} alt={programKindIcon.alt} />
                        <Dropdown>
                            <Dropdown.Toggle variant="success" id="dropdown-basic">
                                ⋮
                            </Dropdown.Toggle>

                            <Dropdown.Menu>
                                <Dropdown.Item as={Button} onClick={() => handleOpenProject(listedProject)}>
                                    <FontAwesomeIcon icon={faFolder} className={"me-2"}/>Open
                                </Dropdown.Item>
                                <Dropdown.Item as={Button} onClick={() => handleDownloadProject(listedProject)}>
                                    <FontAwesomeIcon icon={faDownload} className={"me-2"}/>Download
                                </Dropdown.Item>
                                <Dropdown.Item as={Button} onClick={() => onChangeProjectVisibility()}>
                                    <FontAwesomeIcon icon={faEye} className={"me-2"}/>Change visibility
                                </Dropdown.Item>
                                <Dropdown.Item as={Button} onClick={() => handleDeleteProject(listedProject)}>
                                    <FontAwesomeIcon icon={faTrashCan} className={"me-2"}/>Delete
                                </Dropdown.Item>
                            </Dropdown.Menu>
                        </Dropdown>
                    </div>

                </Card.Header>
                <Card.Body className={"p-4 py-3"} >
                    <Link
                        to={""}
                        onClick={() => handleOpenProject(listedProject)}
                        tabIndex={-1}
                    >
                        <h3 >{listedProject.title}</h3>
                    </Link>
                    <Row className={"share-row"}>
                        <Col sm={12} className={"d-flex justify-content-between p-0 flex-column"}>
                            <p>
                                Visibility: {
                                listedProject.status === ProjectVisibility.PUBLIC ? "Public" :
                                    listedProject.status === ProjectVisibility.UNLISTED ? "Unlisted" :
                                        listedProject.status === ProjectVisibility.PRIVATE ? "Private"
                                            : ""
                            }
                            </p>
                            <br/>
                            <MtimeDisplay mtime={(new Date(listedProject.updated_at)).getTime()}/>
                        </Col>
                    </Row>
                </Card.Body>
            </Card>
    );
};
