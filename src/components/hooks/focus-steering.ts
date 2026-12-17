import { createContext, MouseEventHandler } from "react";
import {
  GlobalFocusSteering,
  GlobalFocusTargetStem,
} from "../../model/junior/global-steer-focus";
import { GroupedFocusManager } from "../../model/junior/grouped-focus";
import { PytchProgramKind } from "../../model/pytch-program-types";
import {
  AsyncUserFlowOnDisposeFun,
  flowWasSettledByUser,
  RunOutcome,
} from "../../model/user-interactions/async-user-flow";
import { assertNever } from "../../utils";
import { UserInteractionMonitor } from "../../model/user-interaction-count";
import { useNonNullContext } from "./non-null-context";

export type FocusContextPageKind =
  | PytchProgramKind
  | "my-projects-list"
  | "demos-list";

type BaseFocusContextT = {
  pageKind: FocusContextPageKind;
  focusBookmarkedItem: GlobalFocusSteering["focusBookmarkedItem"];
  focusBookmarkedItemOrQueue: GroupedFocusManager["focusBookmarkedItemOrQueueRequest"];
  focusGlobalFocusTarget: GlobalFocusSteering["focusGlobalFocusTarget"];
  setBookmark: GroupedFocusManager["setBookmark"];
  bookmarkMaybeFocusOffsetItem: GroupedFocusManager["bookmarkMaybeFocusOffsetItem"];
  bookmarkItemByKeyAndIndex: GroupedFocusManager["bookmarkItemByKeyAndIndex"];
  ensureBookmarkInRange: GroupedFocusManager["ensureBookmarkInRange"];
  setPendingGroupFocusKey: GroupedFocusManager["setPendingKey"];

  groupContainerRefCallback: GroupedFocusManager["containerRefCallback"];
  onGroupItemClick: MouseEventHandler<HTMLElement>;

  onKeyDown: GlobalFocusSteering["onKeyDown"];
};

type PerMethodExtraContext = {
  pageKind: "per-method";
  onDisposeAddScript: () => AsyncUserFlowOnDisposeFun;
  onDisposeChangeHatBlock: AsyncUserFlowOnDisposeFun;
  onDisposeDeleteScript: AsyncUserFlowOnDisposeFun;
  onDisposeAddSprite: () => AsyncUserFlowOnDisposeFun;
  onDisposeDeleteOrRenameSprite: AsyncUserFlowOnDisposeFun;
  onDisposeManipulateAsset: AsyncUserFlowOnDisposeFun;
};

type FlatExtraContext = {
  pageKind: "flat";
  onDisposeManipulateAsset: AsyncUserFlowOnDisposeFun;
};

type MyProjectsListExtraContext = {
  pageKind: "my-projects-list";
  onDisposeRenameProject: AsyncUserFlowOnDisposeFun;
  onDisposeDeleteProject: AsyncUserFlowOnDisposeFun;
  onDisposePublishProject: AsyncUserFlowOnDisposeFun;
};

type DemosListExtraContext = {
  pageKind: "demos-list";
};

type FocusContextT = BaseFocusContextT &
  (
    | PerMethodExtraContext
    | FlatExtraContext
    | MyProjectsListExtraContext
    | DemosListExtraContext
  );

export const FocusContext = createContext<FocusContextT | null>(null);

export const createFocusContext = (
  pageKind: FocusContextPageKind
): FocusContextT => {
  const groupedFocusManager = new GroupedFocusManager();
  const globalFocusSteering = new GlobalFocusSteering(
    pageKind,
    groupedFocusManager
  );

  const focusBookmarkedItemOrQueue =
    groupedFocusManager.focusBookmarkedItemOrQueueRequest.bind(
      groupedFocusManager
    );

  const setBookmark = groupedFocusManager.setBookmark.bind(groupedFocusManager);

  const bookmarkMaybeFocusOffsetItem =
    groupedFocusManager.bookmarkMaybeFocusOffsetItem.bind(groupedFocusManager);

  const bookmarkItemByKeyAndIndex =
    groupedFocusManager.bookmarkItemByKeyAndIndex.bind(groupedFocusManager);

  const ensureBookmarkInRange =
    groupedFocusManager.ensureBookmarkInRange.bind(groupedFocusManager);

  const setPendingGroupFocusKey =
    groupedFocusManager.setPendingKey.bind(groupedFocusManager);

  const focusBookmarkedItem =
    globalFocusSteering.focusBookmarkedItem.bind(globalFocusSteering);

  const focusGlobalFocusTarget =
    globalFocusSteering.focusGlobalFocusTarget.bind(globalFocusSteering);

  const scheduleFocusFun = (stem: GlobalFocusTargetStem) => () => {
    const guard = UserInteractionMonitor.instance().newFocusRequestGuard();
    setTimeout(() => {
      if (guard.stillWanted()) {
        globalFocusSteering.focusBookmarkedItem(stem);
      }
    }, 0);
  };

  type UserSettleFunctions = {
    onCancelled: () => void;
    onCompleted: () => void;
  };
  const onUserSettleFun =
    (funs: UserSettleFunctions) => (runOutcome: RunOutcome) => {
      switch (runOutcome) {
        case "error":
        case "abandoned-by-navigation":
          break;
        case "cancelled-by-user":
          funs.onCancelled();
          break;
        case "completed":
          funs.onCompleted();
          break;
        default:
          assertNever(runOutcome);
      }
    };

  const focusBookmarkedIfUserSettledFun =
    (stem: GlobalFocusTargetStem) => (runOutcome: RunOutcome) => {
      if (flowWasSettledByUser(runOutcome)) {
        // Allow any re-renders to happen.
        scheduleFocusFun(stem)();
      }
    };

  const bookmarkFirstNewItemIfSubmittedFun =
    (stem: GlobalFocusTargetStem) => () => {
      const initialNItems = GlobalFocusSteering.nItemsInGroup(stem);
      return (runOutcome: RunOutcome) => {
        switch (runOutcome) {
          case "completed":
            globalFocusSteering.focusAbsoluteItem(stem, initialNItems);
            break;
          case "cancelled-by-user":
            globalFocusSteering.focusBookmarkedItem(stem);
            break;
          case "abandoned-by-navigation":
          case "error":
            break;
          default:
            assertNever(runOutcome);
        }
      };
    };

  const groupContainerRefCallback =
    groupedFocusManager.containerRefCallback.bind(groupedFocusManager);

  const onGroupItemClick = groupedFocusManager.onItemClick;

  const onKeyDown = globalFocusSteering.onKeyDown.bind(globalFocusSteering);

  const baseContextNub = {
    focusBookmarkedItem,
    focusBookmarkedItemOrQueue,
    focusGlobalFocusTarget,
    setBookmark,
    bookmarkMaybeFocusOffsetItem,
    bookmarkItemByKeyAndIndex,
    ensureBookmarkInRange,

    setPendingGroupFocusKey,
    groupContainerRefCallback,
    onGroupItemClick,

    onKeyDown,
  };

  switch (pageKind) {
    case "per-method": {
      const focusBookmarkedActor =
        focusBookmarkedIfUserSettledFun("gfs__actors");
      const focusBookmarkedActorProp =
        focusBookmarkedIfUserSettledFun("gfs__actorprops");

      const onDisposeAddScript =
        bookmarkFirstNewItemIfSubmittedFun("gfs__actorprops");
      const onDisposeAddSprite =
        bookmarkFirstNewItemIfSubmittedFun("gfs__actors");

      const perMethodExtras = {
        pageKind,
        onDisposeManipulateAsset: focusBookmarkedActorProp,
        onDisposeAddScript,
        onDisposeChangeHatBlock: focusBookmarkedActorProp,
        onDisposeDeleteScript: focusBookmarkedActorProp,
        onDisposeAddSprite,
        onDisposeDeleteOrRenameSprite: focusBookmarkedActor,
      };

      return Object.assign({}, baseContextNub, perMethodExtras);
    }

    case "flat": {
      const onDisposeManipulateAsset =
        focusBookmarkedIfUserSettledFun("gfs__flatassets");

      const flatExtras = {
        pageKind,
        onDisposeManipulateAsset,
      };

      return Object.assign({}, baseContextNub, flatExtras);
    }

    case "my-projects-list": {
      // Renaming sends the project to the top (most recently modified)
      // of the list.  We refresh the list by forcing a database reload,
      // so can't immediately focus the correct project.  Instead we set
      // a pending focus request.
      const onDisposeRenameProject = onUserSettleFun({
        onCancelled: scheduleFocusFun("gfs__projects"),
        onCompleted: () => {
          groupedFocusManager.setBookmark("MyProjectsList", 0);
          groupedFocusManager.setPendingKey("MyProjectsList");
        },
      });

      // Similarly, deleting a project forces a database reload,
      // requiring the "pending focus request" machinery here too.
      const onDisposeDeleteProject = onUserSettleFun({
        onCancelled: scheduleFocusFun("gfs__projects"),
        onCompleted: () => {
          groupedFocusManager.setPendingKey("MyProjectsList");
        },
      });

      const onDisposePublishProject = onUserSettleFun({
        onCancelled: scheduleFocusFun("gfs__projects"),
        onCompleted: () => {
          groupedFocusManager.setPendingKey("MyProjectsList");
        },
      });

      const myProjectListExtras = {
        pageKind,
        onDisposeRenameProject,
        onDisposeDeleteProject,
        onDisposePublishProject,
      };
      return Object.assign({}, baseContextNub, myProjectListExtras);
    }

    case "demos-list": {
      const demosListExtras = { pageKind };
      return Object.assign({}, baseContextNub, demosListExtras);
    }

    default:
      return assertNever(pageKind);
  }
};

export function useFocusContext<KindT extends FocusContextPageKind>(
  pageKind: KindT
): FocusContextT & { pageKind: KindT };
export function useFocusContext(): BaseFocusContextT;
export function useFocusContext<KindT extends FocusContextPageKind>(
  pageKind?: KindT
) {
  const ctx = useNonNullContext(FocusContext);

  if (pageKind != null && ctx.pageKind !== pageKind)
    throw new Error(
      `expecting FocusContext for "${pageKind}" but got "${ctx.pageKind}"`
    );

  return ctx;
}
