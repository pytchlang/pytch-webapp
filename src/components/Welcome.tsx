import React, { useEffect, useRef } from "react";
import { useTranslation } from "react-i18next";
import { NavBanner } from "./NavBanner";
import { EmptyProps } from "../utils";
import { useStoreActions } from "../store";
import { Header } from "./front-page/Header";
import { CodingJourney } from "./front-page/CodingJourney";
import { CardCarousel } from "./front-page/CardCarousel";
import { LearnPython } from "./front-page/LearnPython";
import { ContactInvitation } from "./front-page/ContactInvitation";
import { Footer } from "./front-page/Footer";
import { useScrollToUrlFragment } from "./hooks/use-fragment-scroll";
import "./Welcome.scss";

// Leave this placeholder here for when we want to put announcements on
// the front page.
const NewsLink: React.FC<EmptyProps> = () => {
  return false;
  // In real use, put content into this div:
  // return <div className="Welcome-NewsLink"></div>;
};

// Styled, and in a nav landmark, like the IDE's skip links.  The target
// should be the heading at the start of <main>, not <main> itself,
// because NVDA reads out the entire contents of a newly-focused
// container.
type SkipLinkProps = { targetRef: React.RefObject<HTMLElement | null> };
const SkipToMainLink: React.FC<SkipLinkProps> = ({ targetRef }) => {
  const { t: tWelcome } = useTranslation("welcome");
  const { t: tIde } = useTranslation("ide");
  return (
    <nav
      className="pytch-skip-links"
      aria-label={tIde("skip-links.aria-label")}
    >
      <button
        className="visually-hidden-focusable"
        onClick={() => targetRef.current?.focus()}
      >
        <span>{tWelcome("skip-link.label")}</span>
      </button>
    </nav>
  );
};

const Welcome: React.FC<EmptyProps> = () => {
  const { t } = useTranslation("welcome");
  const headingRef = useRef<HTMLHeadingElement>(null);
  // I have NO IDEA why the following is needed.  I suspect a bug in
  // Vite or the bundler.  Without the following line, the value
  // "pytchAppModel" exported from model/index.ts is not defined before
  // that value is used by store.ts.  It's possible there's a better fix
  // but I am not inclined to go looking for it just now.
  useStoreActions(() => void 0);

  useEffect(() => {
    document.title = "Pytch";
  });

  useScrollToUrlFragment();

  return (
    <>
      <SkipToMainLink targetRef={headingRef} />
      <NavBanner />
      <div className="welcome-text">
        <main>
          <Header headingRef={headingRef} />
          <CodingJourney />

          <p className="pytch-summary h3">{t("pytch-summary")}</p>

          <NewsLink />
          <CardCarousel />
          <LearnPython />
          <ContactInvitation />
        </main>
        <Footer />
      </div>
    </>
  );
};

export default Welcome;
