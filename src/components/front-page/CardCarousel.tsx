import React, { useState } from "react";
import { Trans, useTranslation } from "react-i18next";
import { EmptyProps } from "../../utils";
import TutorialMiniCard from "../TutorialMiniCard";
import { NewTabLink } from "../NewTabLink";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import "./CardCarousel.scss";
import { SectionWithHiddenH2 } from "../SectionWithHiddenH2";
import { useI18nResolvedLanguage } from "../Junior/hooks";
import { useMediaQuery } from "../hooks/use-media-query";
import { widthBreakpointMd, widthBreakpointXl } from "../../layout-constants";

type CardSpec = {
  key: "catch" | "boing" | "qbert" | "splat"; // Used within i18n keys
  slug: string;
  screenshotBasename: string;
  sourceUrl?: string; // For the description's "srcLink", if it has one
};

// TODO: Replace the hard-coded list of tutorial mini-cards with something
// driven by the pytch-tutorials repo?
const kCardSpecs: Array<CardSpec> = [
  {
    key: "catch",
    slug: "chase",
    screenshotBasename: "screenshot.png",
  },
  {
    key: "boing",
    slug: "boing",
    screenshotBasename: "summary-screenshot.png",
    sourceUrl: "https://wireframe.raspberrypi.org/books/code-the-classics1",
  },
  {
    key: "qbert",
    slug: "qbert",
    screenshotBasename: "screenshot.png",
    sourceUrl: "https://wireframe.raspberrypi.org/issues/42",
  },
  {
    key: "splat",
    slug: "splat-the-moles",
    screenshotBasename: "screenshot-w240.jpg",
  },
];

/** Return a copy of `items` rotated so that it starts with the item at
 * index `offset`. */
function rotated<T>(items: Array<T>, offset: number): Array<T> {
  return [...items.slice(offset), ...items.slice(0, offset)];
}

/** Return how many cards there is room to show side by side. */
function useNCardsShown(): number {
  const fitsTwo = useMediaQuery(`(min-width: ${widthBreakpointMd}px)`);
  const fitsThree = useMediaQuery(`(min-width: ${widthBreakpointXl}px)`);
  return fitsThree ? 3 : fitsTwo ? 2 : 1;
}

export const CardCarousel: React.FC<EmptyProps> = () => {
  const { t } = useTranslation("welcome");
  const uiLanguage = useI18nResolvedLanguage();
  const [indexOffset, setIndexOffset] = useState(0);
  const [rotationStatus, setRotationStatus] = useState("");
  const nCardsShown = useNCardsShown();

  const rotatedCards = rotated(kCardSpecs, indexOffset).map(
    ({ key, slug, screenshotBasename, sourceUrl }, idx) => (
      <TutorialMiniCard
        key={key}
        title={t(`card-carousel.${key}.title`)}
        slug={slug}
        screenshotBasename={screenshotBasename}
        hidden={idx >= nCardsShown}
      >
        <p>
          <Trans
            ns="welcome"
            i18nKey={`card-carousel.${key}.description`}
            components={
              sourceUrl != null
                ? { srcLink: <NewTabLink href={sourceUrl} /> }
                : {}
            }
          />
        </p>
      </TutorialMiniCard>
    )
  );

  const rotateBy = (dIndex: number) => {
    const nCards = kCardSpecs.length;
    const newOffset = (indexOffset + dIndex + nCards) % nCards;
    setIndexOffset(newOffset);

    // Set the status only here, rather than working it out on each
    // render, so that nothing is announced on load or on resize.
    const titles = rotated(kCardSpecs, newOffset)
      .slice(0, nCardsShown)
      .map(({ key }) => t(`card-carousel.${key}.title`));
    const listFormat = new Intl.ListFormat(uiLanguage, {
      type: "conjunction",
    });
    const replace = { titles: listFormat.format(titles) };
    setRotationStatus(t("card-carousel.status.showing", { replace }));
  };

  return (
    <SectionWithHiddenH2
      className="CardCarousel"
      headingContent={t("card-carousel.heading")}
    >
      <button
        className="prev-arrow"
        aria-label={t("card-carousel.prev-button.aria-label")}
        onClick={() => rotateBy(-1)}
      >
        <FontAwesomeIcon icon="chevron-left" />
      </button>
      <div className="cards-content">{rotatedCards}</div>
      <p className="rotation-status visually-hidden" role="status">
        {rotationStatus}
      </p>
      <button
        className="next-arrow"
        aria-label={t("card-carousel.next-button.aria-label")}
        onClick={() => rotateBy(1)}
      >
        <FontAwesomeIcon icon="chevron-right" />
      </button>
    </SectionWithHiddenH2>
  );
};
