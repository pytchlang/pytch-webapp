import { Uuid } from "./core-types";

// Compatible with AssetPresentation
export interface AssetMetaData {
  name: string;
  assetInProject: { mimeType: string };
}

export type AssetNames = { fullPathname: string; basename: string };

export type AssetMimeType = "image" | "audio";

export type AssetSourceKind = "this-device" | "media-library";

type AssetNamesByKind = {
  appearances: Array<AssetNames>;
  sounds: Array<AssetNames>;
};

export type AssetPathComponents = {
  actorId: Uuid;
  basename: string;
};

// TODO: Tighten regexp?
const dirnameBasenameRegExp = new RegExp("^([0-9a-f-]{36})/(.*)");

export class AssetMetaDataOps {
  /** Return the first asset within `allAssets` which belongs to the
   * given `targetActorId` and is of the given `targetMimeMajorType`
   * (e.g., `"image"`).  If there is no such asset, return `null`. */
  static firstMatching<T extends AssetMetaData>(
    allAssets: Array<T>,
    targetActorId: Uuid,
    targetMimeMajorType: string
  ): T | null {
    const actorPathPrefix = `${targetActorId}/`;
    const mimeTypePrefix = `${targetMimeMajorType}/`;

    const actorAssetsOfType = allAssets.filter(
      (a) =>
        a.name.startsWith(actorPathPrefix) &&
        a.assetInProject.mimeType.startsWith(mimeTypePrefix)
    );

    return actorAssetsOfType.length === 0 ? null : actorAssetsOfType[0];
  }

  /** Split the given `fullPathname` into the "directory" part, which
   * holds the `actorId`, and the "filename" part, which holds the
   * `basename`. */
  static pathComponents(fullPathname: string): AssetPathComponents {
    const maybeMatch = dirnameBasenameRegExp.exec(fullPathname);
    if (maybeMatch == null) {
      throw new Error(`could not parse "${fullPathname}"`);
    }

    return { actorId: maybeMatch[1], basename: maybeMatch[2] };
  }

  /** Return the "type" (as opposed to the "subtype") of the given
   * `mimeType`, forced to all-lowercase.  The "type" is the part up to
   * but not including the first `/` character. */
  static mimeMajorType(mimeFullType: string): string {
    const slashIdx = mimeFullType.indexOf("/");
    if (slashIdx === -1) {
      throw new Error(`could not parse mime-type "${mimeFullType}"`);
    }
    return mimeFullType.slice(0, slashIdx).toLowerCase();
  }

  /** Return the "type" (as opposed to the "subtype") of the given
   * `mimeType`, forced to all-lowercase, ensuring it is suitable for an
   * asset, i.e., is one of `"image"` or `"audio"`.  The "type" is the
   * part up to but not including the first `/` character.  If the
   * `mimeType` cannot be parsed, or the type is neither `"image"` nor
   * `"audio"`, throw an error, including the `contextMessage` (if
   * supplied) in its message. */
  static mimeAssetKind(
    mimeFullType: string,
    contextMessage?: string
  ): AssetMimeType {
    const context = contextMessage == null ? "" : ` (${contextMessage})`;

    let rawType: string;
    try {
      rawType = AssetMetaDataOps.mimeMajorType(mimeFullType);
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      throw new Error(`${message}${context}`, { cause: err });
    }

    if (rawType !== "image" && rawType !== "audio") {
      throw new Error(
        `mime-type "${rawType}" is not suitable for an asset${context}`
      );
    }
    return rawType;
  }

  /** Return an integer corresponding to the given `mimeMajorType`
   * suitable for sorting, such that costumes/backdrops come before
   * sounds.  Only `image` and `audio` major-types are supported. */
  static mimeMajorTypeSortKey(mimeMajorType: string): number {
    switch (mimeMajorType) {
      case "image":
        return 0;
      case "audio":
        return 1;
      default:
        throw new Error(`unknown major mime-type "${mimeMajorType}"`);
    }
  }

  /** Return the common `actorId` (i.e., "directory") component of the
   * two given full pathnames `fullPathname_0` and `fullPathname_1`.  If
   * those two pathnames do not have equal `actorId` components, throw
   * an error. */
  static commonActorIdComponent(
    fullPathname_0: string,
    fullPathname_1: string
  ): string {
    const actorId_0 = AssetMetaDataOps.pathComponents(fullPathname_0).actorId;
    const actorId_1 = AssetMetaDataOps.pathComponents(fullPathname_1).actorId;

    if (actorId_0 !== actorId_1)
      throw new Error(
        `"${fullPathname_0}" and "${fullPathname_1}"` +
          " have different actorId components"
      );

    return actorId_0;
  }

  /** Return the `basename` (i.e., "filename") component of the given
   * `fullPathname`. */
  static basename(fullPathname: string): string {
    return AssetMetaDataOps.pathComponents(fullPathname).basename;
  }

  /** Return the `actorId` (i.e., "directory") component of the given
   * `fullPathname`. */
  static actorId(fullPathname: string): string {
    return AssetMetaDataOps.pathComponents(fullPathname).actorId;
  }

  /** Given an `actorId`, return a function which returns `true`/`false`
   * according to whether a given `fullPathname` has a "directory" part
   * equal to that `actorId`.  This corresponds to the asset with that
   * `fullPathname` "belonging to" the actor with that `actorId`. */
  static nameBelongsToActor(actorId: Uuid) {
    return (fullPathname: string) =>
      AssetMetaDataOps.actorId(fullPathname) === actorId;
  }

  /** Given an `actorId`, return a function which returns `true`/`false`
   * according to whether a given `AssetMetaData` value has a `name`
   * with "directory" part equal to that `actorId`.  This corresponds to
   * the asset with that metadata "belonging to" the actor with that
   * `actorId`. */
  static belongsToActor(actorId: Uuid) {
    const nameBelongsToActor = AssetMetaDataOps.nameBelongsToActor(actorId);
    return (asset: AssetMetaData) => nameBelongsToActor(asset.name);
  }

  /** Extract the "name" of the asset with the given metadata, in two
   * forms: the full pathname, and its `basename` (i.e., "filename")
   * component. */
  static assetNames(asset: AssetMetaData): AssetNames {
    return {
      fullPathname: asset.name,
      basename: AssetMetaDataOps.basename(asset.name),
    };
  }

  /** Extract, from `allAssets`, those assets which belong to the actor
   * with the given `targetActorId`.  Separate those assets into
   * _appearances_ and _sounds_. */
  static filterByActor(
    allAssets: Array<AssetMetaData>,
    targetActorId: Uuid
  ): AssetNamesByKind {
    const actorAssets = allAssets.filter(
      AssetMetaDataOps.belongsToActor(targetActorId)
    );

    const appearances = actorAssets.filter((a) =>
      a.assetInProject.mimeType.startsWith("image/")
    );

    const sounds = actorAssets.filter((a) =>
      a.assetInProject.mimeType.startsWith("audio/")
    );

    return {
      appearances: appearances.map(AssetMetaDataOps.assetNames),
      sounds: sounds.map(AssetMetaDataOps.assetNames),
    };
  }

  /** Extract from `allAssets` those assets which belong to the actor
   * with the given `targetActorId` and have a `mimeType` starting with
   * the given `targetMimeMajorType`. */
  static filterByActorMimeType<AssetT extends AssetMetaData>(
    allAssets: Array<AssetT>,
    targetActorId: Uuid,
    targetMimeMajorType: AssetMimeType
  ): Array<AssetT> {
    const belongsToTargetActor = AssetMetaDataOps.belongsToActor(targetActorId);
    const mimeTypePrefix = `${targetMimeMajorType}/`;
    return allAssets.filter(
      (asset) =>
        belongsToTargetActor(asset) &&
        asset.assetInProject.mimeType.startsWith(mimeTypePrefix)
    );
  }
}
