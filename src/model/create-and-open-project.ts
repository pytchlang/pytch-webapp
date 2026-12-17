import { NavigateOptions } from "react-router-dom";
import { createNewProject } from "../database/indexed-db";
import { NavigationAbandonmentGuard } from "../navigation-abandonment-guard";
import { PytchAppModelActions } from "./index";
import { ProjectCreationArgs } from "./tutorials";

/** Create a project as described by `creationArgs`, and request
 * navigation to it in the IDE. */
export async function createAndOpenProject(
  creationArgs: ProjectCreationArgs,
  actions: PytchAppModelActions,
  navGuard: NavigationAbandonmentGuard,
  navigateOptions: NavigateOptions
): Promise<void> {
  const { name, options } = creationArgs;
  const project = await navGuard.throwIfAbandoned(
    createNewProject(name, options)
  );

  actions.projectCollection.noteDatabaseChange();
  actions.navigationRequestQueue.enqueue({
    path: `/ide/${project.id}`,
    opts: navigateOptions,
  });
}
