import React, { useState } from "react";
import { Trans, useTranslation } from "react-i18next";
import { EmptyProps } from "../../utils";
import TutorialMiniCard from "../TutorialMiniCard";
import { NewTabLink } from "../NewTabLink";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import "./CardCarousel.scss";
import { SectionWithHiddenH2 } from "../SectionWithHiddenH2";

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

export const CardCarousel: React.FC<EmptyProps> = () => {
  const { t } = useTranslation("welcome");
  const [indexOffset, setIndexOffset] = useState(0);

  const allCards = kCardSpecs.map(
    ({ key, slug, screenshotBasename, sourceUrl }) => (
      <TutorialMiniCard
        key={key}
        title={t(`card-carousel.${key}.title`)}
        slug={slug}
        screenshotBasename={screenshotBasename}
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

  const rotatedCards = [
    ...allCards.slice(indexOffset),
    ...allCards.slice(0, indexOffset),
  ];

  const increaseOffsetFun = (dIndex: number) => () =>
    setIndexOffset((indexOffset + dIndex) % allCards.length);

  return (
    <SectionWithHiddenH2
      className="CardCarousel"
      headingContent={t("card-carousel.heading")}
    >
      <button
        className="prev-arrow"
        aria-label={t("card-carousel.prev-button.aria-label")}
        onClick={increaseOffsetFun(-1)}
      >
        <FontAwesomeIcon icon="chevron-left" />
      </button>
      <div className="cards-content">{rotatedCards}</div>
      <button
        className="next-arrow"
        aria-label={t("card-carousel.next-button.aria-label")}
        onClick={increaseOffsetFun(1)}
      >
        <FontAwesomeIcon icon="chevron-right" />
      </button>
    </SectionWithHiddenH2>
  );
};
