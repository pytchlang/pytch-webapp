import {Action, action, thunk, Thunk} from "easy-peasy";
import {envVarOrFail} from "../env-utils";
import {ProjectDto} from "./project-core";

export type ICloudUser = {
    id: string;
    username: string;
    email: string;
    dto: UserDto | null;
    projects: Array<ProjectDto>;
    setId: Action<ICloudUser, string>;
    setUsername: Action<ICloudUser, string>;
    setEmail: Action<ICloudUser, string>;
    setDto: Action<ICloudUser, UserDto | null>;
    setProjects: Action<ICloudUser, Array<ProjectDto>>;
    loadProjects: Thunk<ICloudUser, null>;
    loadUser: Thunk<ICloudUser, null>;
    deleteProject: Thunk<ICloudUser, ProjectDto, null>;
};

export const cloudUser: ICloudUser = {
    id: "",
    username: "",
    email: "",
    dto: null,
    projects: [],
    setId: action((state, newId) => {
        state.id = newId;
    }),
    setUsername: action((state, newUsername) => {
        state.username = newUsername;
    }),
    setEmail: action((state, newEmail) => {state.email = newEmail}),
    setDto: action((state, newDto) => {state.dto = newDto}),
    setProjects: action((state, newProjects) => {state.projects = newProjects}),
    loadProjects: thunk(async (actions, payload, helpers) => {
        const data = await getCurrentUserProjects();
        try {
            actions.setProjects(data.items);
        } catch (err: any) {
            console.error(err);
            if (err.status == 401) {
                actions.setDto(null);
            }
        }
    } ),
    loadUser: thunk(async (actions, payload, helpers) => {
        try
        {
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
    deleteProject: thunk(async (actions, project, helpers) => {
        console.log("deleting", project)
        handleDeleteProject(project);
    })
}

export async function getUserProfile() {
    console.log("getting user profile");
    let data;

    let res = await api("user-profile", {
        method: "GET",
        headers: {
            'Authorization': `Bearer ${localStorage.getItem("access_token")}`,
        }
    });

    if (res?.ok)
    {
        data = await res.json();
        console.log("user profile", data);
        return data;
    }
    else {
        throw new Error("Could not get user profile data");
    }
}

export async function getCurrentUserProjects() {
    console.log("getting current user projects");
    let data;

    let res = await api("user-profile/projects", {
        method: "GET",
        headers: {
            'Authorization': `Bearer ${localStorage.getItem("access_token")}`,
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

export function refreshAccessToken(verified: boolean) {
    console.log("refresh access token", localStorage.getItem(verified ? "refresh_token" : "unverified_user_refresh_token"));
    return fetch(`${envVarOrFail("BACKEND_URL")}/api/refresh`, {
        method: "POST",
        headers: {
            'Content-Type': 'application/json'
        },
        body: JSON.stringify({
            refresh_token: localStorage.getItem(verified ? "refresh_token" : "unverified_user_refresh_token")
        })
    })
}

let refreshPromise: Promise<Response> | null;

const defaultOptions = {
    credentials: 'include',
};

export const api_unverified = async (...args: Parameters<typeof fetch>) => {
    return api_counted(0, false, ...args)
}

export const api = async (...args: Parameters<typeof fetch>) => {
    return api_counted(0, true, ...args)
}

const api_counted = async (
    retryCount: number,
    verified: boolean,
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
        const res = await fetch(
            new URL(url, `${envVarOrFail("BACKEND_URL")}/api/`),
            {
                ...newOptions as RequestInit,
                headers: {
                    ...options?.headers,
                    'Authorization': `Bearer ${localStorage.getItem(verified ? "access_token" : "unverified_user_access_token")}`,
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
                if (verified && localStorage.getItem("refresh_token") !== null) {
                    // note there's no `await`, we just set up the hold on the refresh process
                    console.log("access token expired, refreshing with", localStorage.getItem("refresh_token"));
                    refreshPromise = refreshAccessToken(verified);
                }
                else if (!verified && localStorage.getItem("unverified_user_refresh_token") !== null) {
                    console.log("access token expired, refreshing with", localStorage.getItem("unverified_user_refresh_token"));
                    refreshPromise = refreshAccessToken(verified);
                }
                else {
                    console.log("no refresh token found");
                    return;
                }
            }
            const refresh_res = await refreshPromise; // wait for in-progress refresh requests
            console.log("refreshed", refresh_res);
            if (refresh_res?.ok) {
                const json = await refresh_res.clone().json(); // FIXME: figure out why clone() is needed
                console.log("adding tokens to storage", json);

                if (verified) {
                    localStorage.setItem("access_token", json.access_token);
                    localStorage.setItem("refresh_token", json.refresh_token);
                    console.log("new access token in storage", localStorage.getItem("access_token"));
                    console.log("new refresh token in storage", localStorage.getItem("refresh_token"));
                }
                else {
                    localStorage.setItem("unverified_user_access_token", json.access_token)
                    localStorage.setItem("unverified_user_refresh_token", json.refresh_token)
                    console.log("new unverified access token in storage", localStorage.getItem("unverified_user_access_token"));
                    console.log("new unverified refresh token in storage", localStorage.getItem("unverified_user_refresh_token"));
                }

                console.log("verified:", verified);

            }
            refreshPromise = null; // clear the promise once resolved

            // recursively call the request with the same params
            // FIXME: this will cause an infinite loop if any endpoint in
            // the backend consistently returns a 401 in any situation that
            // is unrelated to access tokens
            console.log('try again with', localStorage.getItem(verified ? "access_token" : "unverified_user_access_token"))
            return await api_counted(retryCount + 1, verified, ...args);
        }

        throw new Error(`${res.status} ${res.statusText}`);
    }
    console.log("refreshing access token failed");
    signOutUser();
    throw new Error(`Refreshing access token failed after ${retryCount} attempts`);
};

export async function handleDeleteProject(p: ProjectDto) {
    console.log("delete cloud project", p);

    await api(`projects/${p.id}`, {
        method: "DELETE",
    });
}

export function signOutUser() {
    localStorage.removeItem("access_token");
    localStorage.removeItem("refresh_token");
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
    id: CloudUserId;
    username: string;
    email: string;
    role: UserRole;
    created_at: string;
    updated_at: string;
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
