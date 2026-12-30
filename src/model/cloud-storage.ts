import {Action, action, Helpers, thunk, Thunk} from "easy-peasy";
import {envVarOrFail} from "../env-utils";
import {ProjectDto, ProjectId, UpdateProjectDto} from "./project-core";
import {PytchProgramKind} from "./pytch-program-types";

export type ICloudUser = {
    id: string;
    username: string;
    email: string;
    dto: UserDto | null;
    anyDto: UserDto | null;
    projects: Array<ProjectDto> | null;
    anyProjects: Array<ProjectDto> | null;
    setId: Action<ICloudUser, string>;
    setUsername: Action<ICloudUser, string>;
    setEmail: Action<ICloudUser, string>;
    setDto: Action<ICloudUser, UserDto | null>;
    setAnyDto: Action<ICloudUser, UserDto | AnonUserDto | null>;
    setProjects: Action<ICloudUser, Array<ProjectDto> | null>;
    setAnyProjects: Action<ICloudUser, Array<ProjectDto> | null>;
    loadProjects: Thunk<ICloudUser, null>;
    loadAnyProjects: Thunk<ICloudUser, null>;
    loadUser: Thunk<ICloudUser, null>;
    loadAnyUser: Thunk<ICloudUser, CloudUserId, null>;
    updateProject: Thunk<ICloudUser, {projectId: ProjectId, updateProjectDto: UpdateProjectDto}, null>;
    deleteProject: Thunk<ICloudUser, ProjectDto, null>;
};

export const cloudUser: ICloudUser = {
    id: "",
    username: "",
    email: "",
    dto: null,
    anyDto: null,
    projects: [],
    setId: action((state, newId) => {
        state.id = newId;
    }),
    setUsername: action((state, newUsername) => {
        state.username = newUsername;
    }),
    setEmail: action((state, newEmail) => {state.email = newEmail}),
    setDto: action((state, newDto) => {state.dto = newDto}),
    setAnyDto: action((state, newDto) => {state.anyDto = newDto}),
    setProjects: action((state, newProjects) => {state.projects = newProjects}),
    setAnyProjects: action((state, newProjects) => {state.anyProjects = newProjects}),
    loadProjects: thunk(async (actions, payload, helpers) => {
        const data = await getCurrentUserProjects();
        try {
            console.log("setting current user projects", data.items);
            actions.setProjects(data.items);
            helpers.getStoreActions().projectCollection.setCloudAvailable(data.items);
        } catch (err: any) {
            console.error(err);
            if (err.status == 401) {
                actions.setDto(null);
            }
        }
    } ),
    loadAnyProjects: thunk(async (actions, userId, helpers) => {
        console.log("loading any projects from user", userId);
        const data = await getUserProjects(userId);
        try {
            console.log("setting any projects to", data.items)
            actions.setAnyProjects(data.items);
        } catch (err: any) {
            console.error(err);
            if (err.status == 401) {
                actions.setAnyDto(null);
            }
        }
    } ),
    loadAnyUser: thunk(async (actions, userId, helpers) => {
        try
        {
            console.log("loading user", userId);
            let res = await api(`users/${userId}`);

            if (res?.ok)
            {
                const data = await res.json();
                const anonUser = data.data as AnonUserDto;
                console.log("any profile", anonUser);
                actions.setAnyDto(anonUser);
                console.log("loading any projects...")
                actions.loadAnyProjects(userId);
            }
            else {
                throw new Error("Could not get user data");
            }
        }
        catch(err: any) {
            console.error(err);
            if (err.status == 401) {
                actions.setDto(null);
                actions.setProjects(null);
                signOutUser();
            }

        }
    }),
    loadUser: thunk(async (actions, payload, helpers) => {
        try
        {
            console.log("loading user profile");
            const data = await getUserProfile();
            actions.setDto(data);
            actions.loadProjects();
        }
        catch(err: any) {
            console.error(err);
            if (err.status == 401) {
                actions.setDto(null);
                actions.setProjects(null);
                signOutUser();
            }

        }
    }),
    updateProject: thunk(async (actions, payload, helpers) => {
       const { projectId, updateProject } = payload;
       handleUpdateProject(projectId as ProjectId, updateProject as UpdateProjectDto);
       actions.loadUser();
    }),
    deleteProject: thunk(async (actions, project, helpers) => {
        console.log("deleting", project)
        handleDeleteProject(project);
        actions.loadUser();
    })
}

export async function getUserProfile() {
    console.log("getting user profile");
    let data;

    let res = await api("user-profile");
    console.log("user profile response", res);
    if (res?.ok)
    {
        data = await res.json();
        console.log("user profile", data);
        return data;
    }
    else {
        throw new Error(res);
    }
}

export async function getCurrentUserProjects() {
    console.log("getting current user projects");
    let data;

    let res = await api("user-profile/projects", {
        method: "GET",
        headers: {
            // 'Authorization': `Bearer ${localStorage.getItem("access_token")}`,
        }
    });

    if (res?.ok)
    {
        data = await res.json();
        console.log("user projects", data);
        return data;
    }
    else {
        throw new Error(`Could not get user projects: ${res?.status} ${res?.statusText}`);
    }
}

export async function getUserProjects(userId: CloudUserId) {
    console.log("getting user projects", userId);
    let data;

    let res = await api(`users/${userId}/projects`, {
        method: "GET",
        headers: {
            // 'Authorization': `Bearer ${localStorage.getItem("access_token")}`,
        }
    });

    if (res?.ok)
    {
        data = await res.json();
        console.log("user projects", data);
        return data;
    }
    else {
        throw new Error(`Could not get user projects: ${res?.status} ${res?.statusText}`);
    }
}

export function refreshAccessToken() {
    return fetch(`${envVarOrFail("BACKEND_URL")}/api/refresh`, {
        method: "POST",
        credentials: "include",
        headers: {
            'Content-Type': 'application/json',
        }
    })
}

let refreshPromise: Promise<Response> | null;

const defaultOptions = {
    credentials: 'include',
};

export const api = async (...args: Parameters<typeof fetch>) => {
    return api_counted(0, ...args)
}

const api_counted = async (
    retryCount: number,
    ...args: Parameters<typeof fetch>
) => {
    // TODO: add header with bearer token or edit existing header
    if (retryCount < 2) {
        const input = args[0];
        const options = args[1];

        console.log('retries:', retryCount)
        console.log("fetching with", options)
        console.log("headers", options?.headers)

        let url;
        if (input instanceof Request) {
            url = input.url
        } else if (input !== undefined) {
            url = input
        } else {
            throw Error("No input url provided")
        }

        const newOptions = {
            ...defaultOptions,
            ...options
        };
        console.log("fetching with options", {
            ...newOptions as RequestInit,
            headers: {
                ...options?.headers,
            }
        })
        const res = await fetch(
            new URL(url, `${envVarOrFail("BACKEND_URL")}/api/`),
            {
                ...newOptions as RequestInit,
                headers: {
                    ...options?.headers,
                }
            }
        );
        console.log("response:", res);
        if (res.ok) {
            console.log("thumbs up", res)
            return res;
        }
        if (res.status === 401) {
            if (!refreshPromise) {
                refreshPromise = refreshAccessToken();
            }
            const refresh_res = await refreshPromise; // wait for in-progress refresh requests
            console.log("refreshed", refresh_res);
            if (refresh_res?.ok) {
                const json = await refresh_res.clone().json(); // FIXME: figure out why clone() is needed
                console.log("adding tokens to storage", json);
            }
            refreshPromise = null; // clear the promise once resolved

            // recursively call the request with the same params
            // FIXME: this will cause an infinite loop if any endpoint in
            // the backend consistently returns a 401 in any situation that
            // is unrelated to access tokens
            return await api_counted(retryCount + 1, ...args);
        }

        throw new Error(`${res.status} ${res.statusText}`);
    }
    console.log("refreshing access token failed");
    signOutUser();
    throw new Error(`Refreshing access token failed after ${retryCount} attempts`);
};

export async function handleUpdateProject(
    projectId: ProjectId,
    dto: UpdateProjectDto
    ) {
    console.debug("update cloud project", projectId);

    if (Object.keys(dto).length > 0) {
        await api(`projects/${projectId}`, {
            method: "PUT",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify(dto)
        });
    } else {
        Error("Cloud project cannot be updated, because no property to update was provided.")
    }
}

export async function handleDeleteProject(p: ProjectDto) {
    console.debug("delete cloud project", p);
    await api(`projects/${p.id}`, {
        method: "DELETE",
    });
}

export async function signOutUser() {
    // localStorage.removeItem("access_token");
    // localStorage.removeItem("refresh_token");
    await api(`sign-out`);
}

export function parseRole(role: string) {
    switch(role.toLowerCase()) {
        case "admin":
            return 0;
        case "educator":
            return 1;
        case "user":
            return 2;
        case "student":
            return 3;
    }
}

export enum UserRole {
    ADMIN = 0,
    EDUCATOR = 1,
    USER = 2,
    STUDENT = 3
}

export type CloudStatus =
    {
        kind: "local-only";
    } |
    {
        // TODO: consider renaming
        kind: "cloud-stored";
        projectId: CloudProjectId;
        userId: CloudUserId;
        latestVersion: CloudProjectVersion;
    };

export type UserDto = {
    id?: CloudUserId;
    username: string;
    email: string;
    role: UserRole;
    created_at: string;
    updated_at: string;
}

export type AnonUserDto = {
    id?: CloudUserId;
    username: string;
    created_at: string;
}

export type CloudUserId = string;

export enum ProjectVisibility {
    PUBLIC = 0,
    UNLISTED,
    PRIVATE
}

export type CloudProjectId = string;
export type CloudProjectVersion = number;
type DtoType = UserDto | ProjectDto;

export type Page<DtoType> = {
    total: number,
    items: Array<DtoType>,
    page: number,
    size: number,
    pages: number
}
