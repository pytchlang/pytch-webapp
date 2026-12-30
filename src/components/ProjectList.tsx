import React, {KeyboardEventHandler, MouseEventHandler, useEffect,} from "react";
import Button from "react-bootstrap/Button";
import Dropdown from "react-bootstrap/Dropdown";
import Card from "react-bootstrap/Card";
import {ContentLoadingSpinner} from "./Junior/ContentLoadingSpinner";
import {useTranslation} from "react-i18next";
import {IDisplayedProjectSummary, IProjectSummary, LoadingStatus} from "../model/projects";
import {useStoreActions, useStoreState} from "../store";
import {NavBanner} from "./NavBanner";
import {pathWithinApp} from "../env-utils";
import {FontAwesomeIcon} from "@fortawesome/react-fontawesome";
import {useNavigate} from "react-router-dom";
import {assertNever, EmptyProps} from "../utils";
import {MtimeDisplay} from "./MtimeDisplay";
import {EditorKindThumbnail} from "./EditorKindThumbnail";
import {useRunFlow} from "../model";
import {createFocusContext, FocusContext, useFocusContext,} from "./hooks/focus-steering";
import {focusGroupItemClass, kFocusGroupFallbackClassName,} from "../model/junior/grouped-focus";
import {CaptiveContextMenu} from "./CaptiveContextMenu";
import {FocusGroupContainer} from "./FocusGroupContainer";
import {NotableChangeToasts} from "./NotableChangeToasts";
import {ErrorFetchingSomething} from "./ErrorFetchingSomething";
import {Col, Container, Form, Row, Spinner, Tab, Tabs} from "react-bootstrap";
import {CloudStatus, CloudUserId, getCurrentUserProjects, ProjectVisibility, UserDto} from "../model/cloud-storage";
import {ProjectDto, ProjectId} from "../model/project-core";
import {CloudProjectCard} from "./cloud-storage/CloudProjectCard";

type ProjectCardProps = {
  project?: IDisplayedProjectSummary;
  dto?: ProjectDto;
  anySelected: boolean;
};

const Project: React.FC<ProjectCardProps> = ({ project, dto, anySelected }) => {
  const { t } = useTranslation("projects");
  const { t: tCommon } = useTranslation("common");
  const focusContext = useFocusContext("my-projects-list");
  const navigate = useNavigate();

  const runDeleteProject = useRunFlow((f) => f.deleteProjectFlow);
  const runRenameProject = useRunFlow((f) => f.renameProjectFlow);
  const runChangeProjectVisibility = useRunFlow((f) => f.changeProjectVisibilityFlow);

  const toggleSelected = useStoreActions(
    (actions) => actions.projectCollection.toggleProjectSelected
  );

  const dismissButtonTour = useStoreActions(
    (actions) => actions.ideLayout.dismissButtonTour
  );
  const ensureNotFullScreen = useStoreActions(
    (actions) => actions.ideLayout.ensureNotFullScreen
  );
  const clearAllSelected = useStoreActions(
    (actions) => actions.projectCollection.clearAllSelected
  );

  const cloudAvailable = useStoreState(
      (state) => state.projectCollection.cloudAvailable
  )

  const summary = project?.summary.summary ?? "";
  const linkTarget = `/ide/${project?.summary.id}`;

  const onDelete = () => {
    runDeleteProject({
      id: project?.summary.id,
      name: project?.summary.name,
      dto: dto,
      onDispose: focusContext.onDisposeDeleteProject,
    });
  };

  const available: Array<IDisplayedProjectSummary> = useStoreState((state) => state.projectCollection.available);
  const createProject = useRunFlow((f) => f.createProjectFromCloudFlow);
  const runResolveCloudConflict = useRunFlow((f) => f.resolveCloudConflictFlow)
  const cloudUserId: CloudUserId = useStoreState((state) => state.cloudUser.id);

  const onActivate = () => {
    if (anySelected) {
      toggleSelected(project?.summary.id);
    } else {
      console.log("activating project");
      // TODO: Should the following be done in the model?
      const localProject: IDisplayedProjectSummary | undefined =
          available?.filter(
              (l: IDisplayedProjectSummary) =>
                  l.summary.cloudStatus?.kind === "cloud-stored" &&
                  l.summary.cloudStatus?.projectId === dto.id)[0];

      if (
          localProject !== undefined &&
          localProject.summary.cloudStatus.kind === "cloud-stored" &&
          localProject.summary.cloudStatus.latestVersion === dto.version
      ) {
        const localProjectStatus: CloudStatus = localProject.summary.cloudStatus;
        const linkTarget = `/ide/${localProject.summary.id}`;
        console.log("navigating to local project", linkTarget);
        navigate(pathWithinApp(linkTarget));

        console.log("local project version?", localProject.summary)
        if (
            localProjectStatus.kind === "cloud-stored"
            && localProjectStatus.latestVersion === dto.version
            && dto.version
        ) {
          const linkTarget = `/ide/${localProject.summary.id}`;
          console.log("navigating to local project", linkTarget);
          dismissButtonTour();
          ensureNotFullScreen("navigation");
          navigate(pathWithinApp(linkTarget));
        }
        else {
          console.debug("version conflict detected", localProject.summary.cloudStatus, dto)
          // TODO: ask user if they want to continue with local version or cloud version
          runResolveCloudConflict({cloudProject: dto, localProject: localProject})
          // TODO: remove cloud link from local version if user chooses to create new project from newer version
        }
      }
      else {
        createProject({cloudProjectId: dto.id, cloudUserId: cloudUserId, cloudProjectVersion: dto.version})
      }
    }
  };

  const onToggleIsSelected: MouseEventHandler<HTMLElement> = (e) => {
    // Stop the click passing through and opening the project:
    e.stopPropagation();
    focusContext.onGroupItemClick(e);
    toggleSelected(project?.summary.id);
  };

  const onRename = () => {
     runRenameProject({
      projectId: project?.summary.id,
      oldName: project?.summary.name || dto.title,
      dto: dto,
      onDispose: focusContext.onDisposeRenameProject,
    });
  };

  const onChangeProjectVisibility = () => {
    let toUpdate: ProjectDto | null = null;
    if (dto) {
      toUpdate = dto;
    } else if (project?.summary.cloudStatus.kind === "cloud-stored") {
      toUpdate = cloudAvailable
          .filter(
              (c: ProjectDto) => project?.summary.cloudStatus.kind === "cloud-stored" &&
                  c.id === project?.summary.cloudStatus.projectId
          )[0];
    } else {
      throw new Error("Project needs to be uploaded to cloud before it can be published.")
    }

    runChangeProjectVisibility(
      {
        cloudProjectId: toUpdate.id,
        projectName: toUpdate.title,
        oldCloudProjectVisibility: toUpdate.visibility
      }
    );
  };

  const maybeSelectedExtraClass = project?.isSelected ? " selected" : "";

  const onKeyDown: KeyboardEventHandler = (evt) => {
    switch (evt.key) {
      case "x": {
        toggleSelected(project?.summary.id);
        break;
      }
      case "Escape": {
        clearAllSelected();
        break;
      }
    }
  };

  // The click handling for tracking the group focus bookmark is a bit
  // spread out to cover the various cases.

  const cloudUsername = useStoreState((state) => state.cloudUser.username);
  // TODO
  // const accessibleName = t(`project-card.accessible-name`, {
  //   replace: { name: project.summary.name }
  // });

  return (
      <>
        <li>
          <CaptiveContextMenu.Container
              accessibleName={dto?.title || project?.summary.name}
              onKeyDown={onKeyDown}
              className={focusGroupItemClass("ProjectCard-wrapper")}
              onActivate={onActivate}
          >
            <Card className="ProjectCard" onClick={focusContext.onGroupItemClick}>
              <Card.Header>
                <Row>
                <span
                    className={`selection-check${maybeSelectedExtraClass} me-auto`}
                    onClick={onToggleIsSelected}
                >
                  <FontAwesomeIcon className="fa-lg" icon="check-circle" />
                </span>
                </Row>
                <div className={"d-flex flex-row"}>

                  <EditorKindThumbnail programKind={dto?.program_kind || project?.summary.programKind} />
                  { project?.summary.cloudStatus.kind === "cloud-stored" ?
                      <FontAwesomeIcon icon={"cloud"} className={"my-auto ms-3"} size={"lg"}/>
                      : undefined
                  }
                </div>
                <div
                    className="dropdown-wrapper"
                    onClick={(e) => {
                      // Stop the click passing through and opening the project:
                      e.stopPropagation();
                      focusContext.onGroupItemClick(e);
                    }}
                >
                  <CaptiveContextMenu.DropdownMenu>
                    <CaptiveContextMenu.DropdownItem onInvoke={onActivate}>
                      {t("action.open")}
                    </CaptiveContextMenu.DropdownItem>
                    <CaptiveContextMenu.DropdownItem onInvoke={onRename}>
                      {tCommon("action.rename")}
                    </CaptiveContextMenu.DropdownItem>
                    {project?.summary.cloudStatus.kind === "cloud-stored" || dto ?
                        <CaptiveContextMenu.DropdownItem onInvoke={onChangeProjectVisibility}>
                          Change visiblity
                        </CaptiveContextMenu.DropdownItem>
                        :
                        <CaptiveContextMenu.DropdownItem onInvoke={onChangeProjectVisibility}>
                          Upload to cloud (TODO)
                        </CaptiveContextMenu.DropdownItem>
                    }

                    <Dropdown.Divider />
                    <CaptiveContextMenu.DropdownItem
                        className="danger"
                        onInvoke={onDelete}
                    >
                      {tCommon("action.delete")}
                    </CaptiveContextMenu.DropdownItem>
                  </CaptiveContextMenu.DropdownMenu>
                </div>
              </Card.Header>
              <Card.Body>
                <Card.Title className="project-name">
                  {dto?.title || project?.summary.name}
                </Card.Title>
                <div
                    className="project-card-content"
                    data-project-id={dto?.id || project?.summary.id}
                >
                  <div className="project-description">
                    <p className="project-summary mb-3">{summary}</p>
                    <MtimeDisplay mtime={(new Date(dto?.updated_at)).getTime() || project?.summary.mtime} />
                  </div>
                </div>
              </Card.Body>
            </Card>
          </CaptiveContextMenu.Container>
        </li>
      </>
  );
};

const ProjectsLoadingPending: React.FC = () => {
  return (
      <div className="w-100 d-flex justify-content-center">
        <Spinner animation="border" />
      </div>
  );
};

const ProjectsLoadingFailed: React.FC = () => {
  return <ErrorFetchingSomething resourceKeySuffix="project-list" />;
};

const ImportFromGoogleButton: React.FC<{ key: React.Key }> = () => {
  const { t } = useTranslation("projects");
  const googleApiLoadStatus = useStoreState(
    (state) => state.googleDriveImportExport.apiBootStatus.kind
  );
  const launchImportProjectOperation = useStoreActions(
    (actions) => actions.googleDriveImportExport.importProjects
  );

  const importButtonIsDisabled = googleApiLoadStatus !== "succeeded";
  const importButtonText =
    googleApiLoadStatus === "failed"
      ? t("google-drive-unavailable")
      : t("import-from-google-drive");
  const showImportModal = () => launchImportProjectOperation();

  return (
    <Button disabled={importButtonIsDisabled} onClick={showImportModal}>
      {importButtonText}
    </Button>
  );
};

const ProjectListButtons: React.FC<EmptyProps> = () => {
  const { t } = useTranslation("projects");
  const { t: tCommon } = useTranslation("common");
  const focusContext = useFocusContext("my-projects-list");

  const selectedIds = useStoreState(
    (state) => state.projectCollection.availableSelectedIds
  );
  const runCreateProject = useRunFlow((f) => f.createProjectFlow);
  const runUploadZipfiles = useRunFlow((f) => f.uploadZipfilesFlow);
  const runDeleteManyProjects = useRunFlow((f) => f.deleteManyProjectsFlow);

  const clearAllSelected = useStoreActions(
    (actions) => actions.projectCollection.clearAllSelected
  );

  // TODO: Clear all "isSelected" when leaving project list page?

  const nSelected = selectedIds.length;

  if (nSelected > 0) {
    function onCancel() {
      clearAllSelected();
      focusContext.onDisposeDeleteProject("cancelled-by-user");
    }

    const onDelete = () =>
      runDeleteManyProjects({
        ids: selectedIds,
        onDispose: focusContext.onDisposeDeleteProject,
      });

    return (
      <div className="buttons some-selected">
        <div className="intro">
          <Button key="clear-selection" onClick={onCancel}>
            <FontAwesomeIcon icon="arrow-left" />
          </Button>
          <span>{nSelected}</span>
        </div>
        <Button key="delete-selected" variant="danger" onClick={onDelete}>
          {tCommon("action.delete")}
        </Button>
      </div>
    );
  } else {
    const cloudUserDto = useStoreState(
        (state) => state.cloudUser.dto
    );
    const cloudUserId = cloudUserDto?.id;
    console.log("cloud user id found in project list", cloudUserId);
    const createArgs = { initialName: t("create.initial-name"), initialCloudUserId: cloudUserId };
    const showCreateModal = () => runCreateProject(createArgs);
    const showUploadModal = () => runUploadZipfiles();
    return (
        <div className="buttons">
          <Button
              key="create-new"
              className={kFocusGroupFallbackClassName + " project-list-button pe-3"}
              onClick={showCreateModal}
          >
            <FontAwesomeIcon icon={"plus"} className={"me-1"}/>{t("action.create-new")}
          </Button>
          <Button key="upload" className={"project-list-button pe-3"} onClick={showUploadModal}>
            <FontAwesomeIcon icon={"upload"} className={"me-1"}/>{t("action.upload")}
          </Button>
          <ImportFromGoogleButton key="import-from-google" />
        </div>
    );
  }
};

const LoadedProjectList: React.FC = () => {
  const available: Array<IDisplayedProjectSummary> = useStoreState((state) => state.projectCollection.available);
  const cloudAvailable: Array<ProjectDto> = useStoreState((state) => state.projectCollection.cloudAvailable);
  const setCloudAvailable = useStoreActions((actions) => actions.projectCollection.setCloudAvailable);
  const focusContext = useFocusContext("my-projects-list");

  async function loadCloudAvailable() {
    try {
      const data: Array<ProjectDto> = await getCurrentUserProjects();
      const filteredData = data.items.filter((p: ProjectDto) => p.archived === false)
      setCloudAvailable(filteredData);
    } catch (err: any) {
      console.error(err);
      if (err.status == 401) {
        setCloudAvailable([]);
      }
    }
  }

  useEffect(() => {
    loadCloudAvailable();
  }, []);


  // TODO: should client versions of a cloud project be prioritised over the server-version?

  const selectedIds = useStoreState(
    (state) => state.projectCollection.availableSelectedIds
  );
  const anySelected = selectedIds.length > 0;

  const currentCloudUserDto = useStoreState(
      (state) => state.cloudUser.dto
  )

  console.log('current cloud user id', currentCloudUserDto?.id, available, cloudAvailable)

  // Mark as a global-focus-steering target even though there is no
  // keystroke shortcut for it.  We use this for directing focus after
  // settling an operation on a project (rename or delete).
  return (
      <>
        <FocusGroupContainer
            className="gfs__projects__container"
            groupedFocusKey="MyProjectsList"
        >
          <Container>
            <Row>
              <ProjectListButtons />
            </Row>
            <Row>
              <Col xs={0} sm={0} md={6} lg={8}></Col>
              <Col className={"d-flex flex-row"}>
                 <Form.Select aria-label="Default select example">
                  <option>Program type</option>
                  <option value="1">One</option>
                  <option value="2">Two</option>
                </Form.Select>

                <Form.Select aria-label="Default select example">
                  <option>Sort by</option>
                  <option value="1">Last modified</option>
                  <option value="2">A-Z</option>
                </Form.Select>
              </Col>
            </Row>
            <ol className={(anySelected ? "some-selected" : "") + "mt-4"}>
              {
                  currentCloudUserDto === null ?
                  <Row>
                    {available.filter((p) => p.summary.cloudStatus?.kind === "cloud-stored" && p.summary.cloudStatus?.userId === currentCloudUserDto?.id).map((p) => (
                        <Col xs={12} sm={6} md={4} lg={3}>
                          <Project key={p.summary.id} project={p} anySelected={anySelected} />
                        </Col>
                    ))}
                  </Row>
                      :
                      <Tabs
                          defaultActiveKey="cloud-projects"
                          id="project-tabs"
                          className="mb-3"
                      >
                        <Tab eventKey="cloud-projects" title="Cloud">
                          <Row>
                            {
                              cloudAvailable.length === 0 ?
                                  (
                                      <p className={"mt-5 w-100 text-center"}>No cloud projects found.</p>
                                  )
                                  :
                                  cloudAvailable?.map(
                                      (p: ProjectDto) => {

                                        for (let a of available) {
                                          const availableProject: IDisplayedProjectSummary = a as IDisplayedProjectSummary;
                                          if (
                                              availableProject.summary?.cloudStatus?.kind === "cloud-stored" &&
                                              availableProject.summary?.cloudStatus?.userId === currentCloudUserDto.id &&
                                              availableProject.summary?.cloudStatus?.projectId === p.id &&
                                              availableProject.summary?.mtime > (new Date(p.updated_at)).getTime()
                                          ) {
                                            console.log("newer local cloud project found", a)
                                            return (
                                                <Col xs={12} sm={6} md={4} lg={3}>
                                                  <Project key={availableProject.summary.id} project={availableProject} dto={p} anySelected={anySelected} />
                                                </Col>
                                            )
                                          }
                                        }

                                        return (
                                            <Col xs={12} sm={6} md={4} lg={3}>
                                              {/*<CloudProjectCard*/}
                                              {/*    listedProject={p}*/}
                                              {/*    getUserProjects={loadCloudAvailable}*/}
                                              {/*    localAvailable={available}*/}
                                              {/*/>*/}
                                              <Project key={p.id} dto={p} anySelected={anySelected} />
                                            </Col>
                                        );
                                      }
                                  )
                            }
                          </Row>
                        </Tab>
                        <Tab eventKey="local-projects" title="Local">
                          <Row>
                            {available.filter((p: IDisplayedProjectSummary) => p.summary.cloudStatus?.kind === "local-only").map((p) => (
                                <Col xs={12} sm={6} md={4} lg={3}>
                                  <Project key={p.summary.id} project={p} anySelected={anySelected} />
                                </Col>
                            ))}
                          </Row>
                        </Tab>
                      </Tabs>
              }
            </ol>
          </Container>
        </FocusGroupContainer>
      </>
  );
};

const componentFromState = (stateKind: LoadingStatus["kind"]): React.FC => {
  switch (stateKind) {
    case "pending":
      return ContentLoadingSpinner;
    case "succeeded":
      return LoadedProjectList;
    case "failed":
      return ProjectsLoadingFailed;
    default:
      return assertNever(stateKind);
  }
};

const MaybeProjectList: React.FC<EmptyProps> = () => {
  const { t } = useTranslation("projects");

  // Don't care about the value; just want to know when it changes.
  useStoreState((state) => state.projectCollection.loadSeqnumNeeded);

  const doLoadingWork = useStoreActions(
    (actions) => actions.projectCollection.doLoadingWork
  );
  const deactivateProject = useStoreActions(
    (actions) => actions.activeProject.deactivate
  );
  const loadingStatusKind = useStoreState(
    (state) => state.projectCollection.loadingStatus.kind
  );

  useEffect(() => {
    document.title = t("page-title");
    doLoadingWork();
  });

  const paneRef = React.useRef<HTMLDivElement>(null);

  useEffect(() => {
    deactivateProject();
    paneRef.current?.focus();
  });

  const InnerComponent = componentFromState(loadingStatusKind);

  return (
    <>
      <NavBanner />
      <NotableChangeToasts />
      <div className="ProjectList" tabIndex={-1} ref={paneRef}>
        <h1>{t("page-heading")}</h1>
        <InnerComponent />
      </div>
    </>
  );
};

export const ProjectList: React.FC<EmptyProps> = () => {
  const focusContext = createFocusContext("my-projects-list");
  return (
    <FocusContext value={focusContext}>
      <MaybeProjectList />
    </FocusContext>
  );
};
