import { ITutorialSummary } from "../model/tutorials";
import {
  TutorialId,
  ITutorialContent,
  tutorialContentFromHTML,
  tutorialUrl,
  patchImageSrcURLs,
  tutorialResourceText,
} from "../model/tutorial";
import { failIfNull } from "../utils";
import { tutorialMetadataFromElement } from "../model/tutorial-metadata";

/** Parse the given `rawHTML`, the content of the tutorials index, into
 * an array of tutorial summaries. */
export const tutorialSummariesFromHTML = (
  rawHTML: string
): Array<ITutorialSummary> => {
  const indexDiv = document.createElement("div");
  indexDiv.innerHTML = rawHTML;

  const summaryDivs = indexDiv.querySelectorAll("div.tutorial-summary");
  const summaries: Array<ITutorialSummary> = [];

  summaryDivs.forEach((elt: Element) => {
    const div = elt as HTMLDivElement;
    const slug = failIfNull(div.dataset.tutorialName, "no slug found");

    const metadata = tutorialMetadataFromElement(
      div,
      `tutorial-index.html (${slug})`
    );

    patchImageSrcURLs(slug, div);

    // The title (H1) will be rendered separately, from the displayName
    // metadata property.
    const contentNodes = Array.from(div.childNodes).filter(
      (n) => n.nodeName !== "H1"
    );

    summaries.push({ slug, contentNodes, metadata });
  });

  return summaries;
};

export const allTutorialSummaries = async () => {
  const rawHTML = await tutorialResourceText("tutorial-index.html");
  return tutorialSummariesFromHTML(rawHTML);
};

export const tutorialContent = async (
  slug: TutorialId
): Promise<ITutorialContent> => {
  const rawHTML = await tutorialResourceText(`${slug}/tutorial.html`);
  return tutorialContentFromHTML(slug, rawHTML);
};

export const tutorialAssetURLs = async (
  slug: TutorialId
): Promise<Array<string>> => {
  const assetsJson = await tutorialResourceText(`${slug}/project-assets.json`);
  const assetRawURLs = JSON.parse(assetsJson);
  const assetURLs = assetRawURLs.map(tutorialUrl);
  console.log(assetURLs);
  return assetURLs;
};
