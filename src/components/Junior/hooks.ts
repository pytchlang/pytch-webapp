import { State, Actions } from "easy-peasy";
import { PytchProgramOps } from "../../model/pytch-program";
import { useStoreActions, useStoreState } from "../../store";
import {
  ConnectDragPreview,
  ConnectDragSource,
  ConnectDropTarget,
  useDrag,
  useDrop,
} from "react-dnd";
import { useCallback } from "react";

import { IPytchAppModel } from "../../model";
import { ActivityBarTabKey, EditState } from "../../model/junior/edit-state";
import {
  ActorKind,
  ActorNub,
  ActorNubOps,
  AssetMetaDataOps,
  AssetMimeType,
  EventDescriptor,
  HandlerUpsertionOperation,
  StructuredProgram,
  StructuredProgramOps,
  Uuid,
} from "../../model/junior/structured-program";
import { useFocusContext } from "../hooks/focus-steering";
import { assertNever, failIfNull, OpensInNewTabHint } from "../../utils";
import { kHandlerHatBlockOptions } from "../../model/junior/upsert-hat-block";
import { ReorderDirection } from "../../model/junior/grouped-focus";
import { AssetPresentation } from "../../model/asset";
import { ProjectId } from "../../model/project-core";
import { useTranslation } from "react-i18next";
import { descriptorFromBrowserKeyName } from "../../model/junior/keyboard-layout";
import { UserInteractionMonitor } from "../../model/user-interaction-count";

type JrEditStateMapper<R> = (state: State<EditState>) => R;
type JrEditActionsMapper<R> = (actions: Actions<EditState>) => R;

/** Like `useStoreState()`, but just within the top-level `jrEditState`
 * model slice.  The given `mapState` function is passed
 * `state.jrEditState` rather than the top-level `state`. */
export function useJrEditState<R>(mapState: JrEditStateMapper<R>): R {
  return useStoreState((state) => mapState(state.jrEditState));
}

/** Like `useStoreActions()`, but just within the top-level
 * `jrEditState` model slice.  The given `mapActions` function is passed
 * `actions.jrEditState` rather than the top-level `actions`. */
export function useJrEditActions<R>(mapActions: JrEditActionsMapper<R>): R {
  return useStoreActions((actions) => mapActions(actions.jrEditState));
}

type JrProgramMapper<R> = (program: StructuredProgram) => R;
export function useMappedProgram<R>(
  label: string,
  mapProgram: JrProgramMapper<R>,
  equalityFn?: (prev: R, next: R) => boolean
) {
  return useStoreState((state) => {
    const program = PytchProgramOps.ensureKind(
      label,
      state.activeProject.project.program,
      "per-method"
    );
    return mapProgram(program.program);
  }, equalityFn);
}

export const useStructuredProgram = (label: string) =>
  useMappedProgram(label, (program) => program);

export const activeActorKindSelector = (state: State<IPytchAppModel>) => {
  const program = state.activeProject.project.program;
  const programKind = program.kind;
  if (programKind !== "per-method") {
    throw new Error("useActiveActorKind(): expecting per-method program");
  }

  const activeActorId = state.jrEditState.activeActor;
  const activeActor = StructuredProgramOps.uniqueActorById(
    program.program,
    activeActorId
  );

  return activeActor.kind;
};

export const useActiveActorKind = () => useStoreState(activeActorKindSelector);

export const useActorNubs = () => {
  const mapProgram: JrProgramMapper<Array<ActorNub>> = (program) =>
    program.actors.map((a) => ({ id: a.id, kind: a.kind, name: a.name }));

  return useMappedProgram("useActorNubs()", mapProgram, ActorNubOps.eqArrays);
};

////////////////////////////////////////////////////////////////////////////////
// General helpers for drag/drop.
// https://github.com/react-dnd/react-dnd/issues/3655#issuecomment-2578808024

function useRefFromConnector(connector: (el: HTMLElement) => void) {
  return useCallback(
    (element: HTMLElement | null) => {
      if (element) {
        connector(element);
      }
    },
    [connector]
  );
}

function useRefFromDragConnector<PropsT>([props, connector, preview]: [
  PropsT,
  ConnectDragSource,
  ConnectDragPreview,
]) {
  const ref = useRefFromConnector(connector);
  return [props, ref, preview] as const;
}

function useRefFromDropConnector<PropsT>([props, connector]: [
  PropsT,
  ConnectDropTarget,
]) {
  const ref = useRefFromConnector(connector);
  return [props, ref] as const;
}

////////////////////////////////////////////////////////////////////////////////
// Helpers for drag/drop of Pytch scripts.

type PytchScriptDragItem = { handlerId: Uuid };

type PytchScriptDragProps = { isDragging: boolean };
export const usePytchScriptDrag = (handlerId: Uuid) => {
  const setScriptDragInProgress = useJrEditActions(
    (a) => a.setScriptDragInProgress
  );
  return useRefFromDragConnector(
    useDrag<PytchScriptDragItem, void, PytchScriptDragProps>(
      () => ({
        type: "pytch-script",
        item: () => {
          setScriptDragInProgress(true);
          return { handlerId };
        },
        collect: (monitor) => ({
          isDragging: monitor.isDragging(),
        }),
        end: () => {
          setScriptDragInProgress(false);
        },
      }),
      [setScriptDragInProgress]
    )
  );
};

type PytchScriptDropProps = { hasDragItemOver: boolean };
export const usePytchScriptDrop = (actorId: Uuid, handlerId: Uuid) => {
  const reorderHandlers = useStoreActions(
    (actions) => actions.activeProject.reorderHandlers
  );

  return useRefFromDropConnector(
    useDrop<PytchScriptDragItem, void, PytchScriptDropProps>(
      () => ({
        accept: "pytch-script",
        canDrop: (item) => item.handlerId !== handlerId,
        drop: (item) => {
          reorderHandlers({
            actorId,
            movingHandlerId: item.handlerId,
            targetHandlerId: handlerId,
          });
        },
        collect: (monitor) => ({
          hasDragItemOver: monitor.canDrop() && monitor.isOver(),
        }),
      }),
      [reorderHandlers]
    )
  );
};

////////////////////////////////////////////////////////////////////////////////
// Helpers for reordering AssetCards.

type AssetCardDragItem = { fullPathname: string };

type AssetCardDragProps = { isDragging: boolean };
export const useAssetCardDrag = (fullPathname: string, allowed: boolean) => {
  return useRefFromDragConnector(
    useDrag<AssetCardDragItem, void, AssetCardDragProps>(() => ({
      canDrag: allowed,
      type: "jr-asset-card",
      item: { fullPathname },
      collect: (monitor) => ({ isDragging: monitor.isDragging() }),
    }))
  );
};

type AssetCardDropProps = { hasDragItemOver: boolean };
export const useAssetCardDrop = (fullPathname: string, allowed: boolean) => {
  const projectId = useStoreState((state) => state.activeProject.project.id);
  const reorderAssets = useStoreActions(
    (actions) => actions.activeProject.reorderAssetsAndSync
  );

  return useRefFromDropConnector(
    useDrop<AssetCardDragItem, void, AssetCardDropProps>(() => ({
      accept: "jr-asset-card",
      canDrop: (item) => allowed && item.fullPathname !== fullPathname,
      drop: (item) => {
        console.log("Dropping!", item);
        reorderAssets({
          projectId,
          movingAssetName: item.fullPathname,
          targetAssetName: fullPathname,
        });
      },
      collect: (monitor) => ({
        hasDragItemOver: monitor.canDrop() && monitor.isOver(),
      }),
    }))
  );
};

export type AssetCardSwapWithAdjacentFuns = {
  swapWithPrev: (() => void) | null;
  swapWithNext: (() => void) | null;
} | null;
export const useAssetCardSwapWithAdjacent = (
  assetKind: AssetMimeType,
  reorderingAllowed: boolean,
  movingAssetName: string,
  prevPathname: string | undefined,
  nextPathname: string | undefined
): AssetCardSwapWithAdjacentFuns => {
  const focusContext = useFocusContext();
  const projectId = useStoreState((state) => state.activeProject.project.id);
  const reorderAssets = useStoreActions(
    (actions) => actions.activeProject.reorderAssetsAndSync
  );

  if (!reorderingAllowed) {
    return null;
  }

  // This is too tightly coupled.  We rely on the fact that reordering
  // is allowed for both asset-kinds when in a "per-method" project, and
  // no reordering is allowed for "flat".  So if we get to this point,
  // we know the various pathnames refer to per-method assets and that
  // we are in the per-method IDE.

  const actorId = AssetMetaDataOps.actorId(movingAssetName);
  const focusKeyTail = assetKind === "audio" ? "sounds" : "appearances";
  const groupedFocusKey = `ActorProperties/${actorId}/${focusKeyTail}`;

  const reorderFun = (targetAssetName: string | undefined, offset: number) =>
    targetAssetName == null
      ? null
      : async () => {
          const guard =
            UserInteractionMonitor.instance().newFocusRequestGuard();
          await reorderAssets({ projectId, movingAssetName, targetAssetName });
          focusContext.bookmarkMaybeFocusOffsetItem(groupedFocusKey, offset, {
            doFocus: guard.stillWanted(),
          });
        };

  const swapWithPrev = reorderFun(prevPathname, -1);
  const swapWithNext = reorderFun(nextPathname, 1);

  return { swapWithPrev, swapWithNext };
};

const tryAssetIndexFromElt = (elt: HTMLElement): number | undefined => {
  const assetCardDiv = elt.querySelector(
    ":scope > div.AssetCard"
  ) as HTMLDivElement | null;
  if (assetCardDiv == null) {
    console.warn("could not find AssetCard within", elt);
    return;
  }

  const movingAssetIdxStr = assetCardDiv.dataset.assetIdx;
  if (movingAssetIdxStr == null) {
    console.warn("no data-asset-idx attr within", assetCardDiv);
    return;
  }

  const movingAssetIdx = parseInt(movingAssetIdxStr);
  if (isNaN(movingAssetIdx)) {
    const message = `bad data-asset-idx attr "${movingAssetIdxStr}"`;
    console.warn(message, assetCardDiv);
    return;
  }

  return movingAssetIdx;
};

export const useReorderAssetFromEltFunc = (
  projectId: ProjectId,
  displayedAssets: Array<AssetPresentation>
) => {
  const reorderAction = useStoreActions(
    (a) => a.activeProject.reorderAssetsAndSync
  );

  return async (elt: HTMLElement, dir: ReorderDirection) => {
    const assetOffset = dir === "earlier" ? -1 : 1;

    const movingAssetIdx = tryAssetIndexFromElt(elt);
    if (movingAssetIdx == null) return;

    const movingAssetName = displayedAssets[movingAssetIdx].assetInProject.name;

    const targetAsset = displayedAssets[movingAssetIdx + assetOffset];
    if (targetAsset == null) return;

    const targetAssetName = targetAsset.assetInProject.name;

    await reorderAction({ projectId, movingAssetName, targetAssetName });
  };
};

////////////////////////////////////////////////////////////////////////////////
// Helpers for drag/drop of hat blocks from help sidebar.

type HelpHatBlockDragItem = { eventDescriptor?: EventDescriptor };
type HelpHatBlockDragProps = { isDragging: boolean };
type HelpHatBlockDropProps = { hasDragItemOver: boolean };

export const useHelpHatBlockDrag = (eventDescriptor?: EventDescriptor) => {
  const setScriptDragInProgress = useJrEditActions(
    (a) => a.setScriptDragInProgress
  );
  return useRefFromDragConnector(
    useDrag<HelpHatBlockDragItem, void, HelpHatBlockDragProps>(
      () => ({
        canDrag: eventDescriptor != null,
        type: "help-hat-block",
        item: () => {
          setScriptDragInProgress(true);
          return { eventDescriptor };
        },
        collect: (monitor) => ({ isDragging: monitor.isDragging() }),
        end: () => {
          setScriptDragInProgress(false);
        },
      }),
      [eventDescriptor, setScriptDragInProgress]
    )
  );
};

export const useHelpHatBlockDrop = (actorId: Uuid) => {
  const upsertHandler = useStoreActions(
    (actions) => actions.activeProject.upsertHandler
  );

  return useRefFromDropConnector(
    useDrop<HelpHatBlockDragItem, void, HelpHatBlockDropProps>(
      () => ({
        accept: "help-hat-block",
        drop: (item) => {
          const eventDescriptor = item.eventDescriptor;
          if (eventDescriptor == null) return; // Shouldn't happen.
          upsertHandler({
            action: { kind: "insert" },
            actorId,
            eventDescriptor,
          });
        },
        collect: (monitor) => ({ hasDragItemOver: monitor.isOver() }),
      }),
      [actorId]
    )
  );
};

////////////////////////////////////////////////////////////////////////////////

export const useI18nResolvedLanguage = (): string => {
  const { i18n } = useTranslation();
  const resolvedLng = i18n.resolvedLanguage;
  if (resolvedLng == null) {
    console.warn("I18n: no resolved language");
    return "unknown";
  } else {
    return resolvedLng;
  }
};

/** Return the value for the `lang` attribute of an element holding UI
 * text, i.e., text in the current UI language.  This is needed within
 * an element whose `lang` is some other language, such as a tutorial's
 * content.  Return `undefined` if the UI language is not known. */
export const useUiLangAttribute = (): string | undefined => {
  const uiLanguage = useI18nResolvedLanguage();
  return uiLanguage === "unknown" ? undefined : uiLanguage;
};

/** Return the hint, in the current UI language, for links which open
 * in a new tab.  See `makeLinksOpenInNewTab()`. */
export const useOpensInNewTabHint = (): OpensInNewTabHint => {
  const { t } = useTranslation("common");
  const lang = useUiLangAttribute();
  return { text: t("link.opens-in-new-tab.hint"), lang };
};

export const useSetLanguageFun = () => {
  const setLanguage = useStoreActions(
    (actions) => actions.i18nContextState.setLanguage
  );
  return (lng: string) => () => setLanguage(lng);
};

////////////////////////////////////////////////////////////////////////////////

export const useLaunchUpsertHatBlockFlow = (
  actorKind: ActorKind,
  operation: HandlerUpsertionOperation
) => {
  const { t } = useTranslation("ide");
  const focusContext = useFocusContext("per-method");
  const launchUpsertAction = useJrEditActions((a) => a.upsertHatBlockFlow.run);

  return () => {
    const modalFocusGroupKey = `UpsertHandlerModal/${actorKind}`;

    // If an update, start with focus on the previous hat-block.
    if (operation.action.kind === "update") {
      const kindOptions = failIfNull(
        kHandlerHatBlockOptions.get(actorKind),
        `could not get hat-block options array for ${actorKind}`
      );

      const previousKind = operation.action.previousEvent.kind;
      const previousKindIndex = kindOptions.indexOf(previousKind);
      if (previousKindIndex === -1) {
        throw new Error(
          `could not find previous kind "${previousKind}"` +
            ` in hat-block options list for "${actorKind}"`
        );
      }

      focusContext.setBookmark(modalFocusGroupKey, previousKindIndex);
    }

    // Send focus to the bookmarked hat-block when the modal renders.
    focusContext.setPendingGroupFocusKey(modalFocusGroupKey);

    const onDispose = (() => {
      switch (operation.action.kind) {
        case "insert":
          return focusContext.onDisposeAddScript();
        case "update":
          return focusContext.onDisposeChangeHatBlock;
        default:
          return assertNever(operation.action);
      }
    })();

    const newWhenIReceiveMessage = t("hat-block-content.new-message-received");

    launchUpsertAction({
      operation,
      actorKind,
      newWhenIReceiveMessage,
      onDispose,
    });
  };
};

/** Return plain text describing the hat-block for the given `event`
 * within an actor of the given `actorKind`, for use as (part of) an
 * accessible name. */
export const useHatBlockLabel = (
  actorKind: ActorKind,
  event: EventDescriptor
): string => {
  const { t } = useTranslation("ide");
  switch (event.kind) {
    case "green-flag":
      return t("hat-block-label.green-flag");
    case "clicked":
      return t(`hat-block-label.clicked.${actorKind}`);
    case "start-as-clone":
      return t("hat-block-label.start-as-clone");
    case "key-pressed": {
      const key = descriptorFromBrowserKeyName(event.keyName).displayName;
      return t("hat-block-label.key-pressed", { replace: { key } });
    }
    case "message-received":
      return t("hat-block-label.message-received", {
        replace: { message: event.message },
      });
    default:
      return assertNever(event);
  }
};

////////////////////////////////////////////////////////////////////////////////

export type SelfAndAdjacentHandlerIds = {
  prev: Uuid | null;
  self: Uuid;
  next: Uuid | null;
};

export const useReorderScriptFuncs = (
  actorId: Uuid,
  handlerIds: SelfAndAdjacentHandlerIds
) => {
  const focusContext = useFocusContext("per-method");
  const reorderHandlers = useStoreActions(
    (actions) => actions.activeProject.reorderHandlers
  );

  const groupedFocusKey = `ActorProperties/${actorId}/code`;
  const swapWithAdjacentFun =
    (targetHandlerId: Uuid | null, bookmarkOffset: number) => () => {
      if (targetHandlerId != null) {
        reorderHandlers({
          actorId,
          movingHandlerId: handlerIds.self,
          targetHandlerId,
        });

        // Defer updating bookmark until CodeEditor has re-rendered with
        // new order of scripts.
        const guard = UserInteractionMonitor.instance().newFocusRequestGuard();
        setTimeout(() => {
          focusContext.bookmarkMaybeFocusOffsetItem(
            groupedFocusKey,
            bookmarkOffset,
            { doFocus: guard.stillWanted() }
          );
        });
      }
    };

  const swapWithPrev = swapWithAdjacentFun(handlerIds.prev, -1);
  const swapWithNext = swapWithAdjacentFun(handlerIds.next, 1);

  return { swapWithPrev, swapWithNext };
};

export const useReorderScriptFromEltFunc = (actorId: Uuid) => {
  const reorderAction = useStoreActions((a) => a.activeProject.reorderHandlers);
  const focusContext = useFocusContext("per-method");

  return async (elt: HTMLElement, dir: ReorderDirection) => {
    const pytchScriptEditorDiv = elt.querySelector(
      ":scope div.PytchScriptEditor"
    ) as HTMLDivElement | null;
    if (pytchScriptEditorDiv == null) {
      console.warn("could not find PytchScriptEditor within", elt);
      return;
    }

    const movingHandlerId = pytchScriptEditorDiv.dataset.handlerId;
    if (movingHandlerId == null) {
      console.warn("no data-handler-id attr within", pytchScriptEditorDiv);
      return;
    }

    const targetHandlerId =
      dir === "earlier"
        ? pytchScriptEditorDiv.dataset.prevHandlerId
        : pytchScriptEditorDiv.dataset.nextHandlerId;

    if (targetHandlerId != null) {
      reorderAction({ actorId, movingHandlerId, targetHandlerId });
      const guard = UserInteractionMonitor.instance().newFocusRequestGuard();
      setTimeout(() => {
        if (guard.stillWanted()) {
          const groupedFocusKey = `ActorProperties/${actorId}/code`;
          focusContext.focusBookmarkedItemOrQueue(groupedFocusKey);
        }
      });
    }
  };
};

////////////////////////////////////////////////////////////////////////////////

export const useActivityTabIsActive: () => (
  tab: ActivityBarTabKey
) => boolean = () => {
  const activityState = useJrEditState((s) => s.activityContentState);
  return (tab) =>
    activityState.kind === "expanded" && activityState.tab === tab;
};
