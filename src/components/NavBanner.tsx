import React, { useEffect, useId, useState } from "react";
import { envVarOrDefault, withinSite } from "../env-utils";
import { Link } from "./LinkWithinApp";
import { pytchResearchSiteUrl } from "../constants";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import classNames from "classnames";

import "../pytch-navbar.scss";
import { IconProp } from "@fortawesome/fontawesome-svg-core";

import pytchLogo from "../images/pytch.png";
import { ExternalLinkIndicator } from "./decorations";
import { NavDropdown } from "react-bootstrap";
import {
  useI18nResolvedLanguage,
  useJrEditActions,
  useSetLanguageFun,
} from "./Junior/hooks";
import {
  kLanguagePreferenceOrder,
  languageDisplayName,
} from "../model/languages";
import { EmptyProps } from "../utils";
import { useTranslation } from "react-i18next";

const NavbarLanguageChooser: React.FC<EmptyProps> = () => {
  const { t } = useTranslation("ide");
  const resolvedLanguage = useI18nResolvedLanguage();
  const setLanguageFun = useSetLanguageFun();

  // NavDropdown gives no way to pass props (e.g., aria-label) to its
  // toggle, so name the toggle by visually-hidden content.  Re-use
  // translation for the IDE's language-chooser header.
  const toggleContent = (
    <>
      <FontAwesomeIcon icon="language" aria-hidden="true" />
      <span className="visually-hidden">{t("language-chooser.header")}</span>
    </>
  );

  return (
    <NavDropdown className="NavbarLanguageChooser" title={toggleContent}>
      {kLanguagePreferenceOrder.map((lngCode) => {
        const lngName = languageDisplayName(lngCode);
        const isCurrent = lngCode === resolvedLanguage;
        return (
          <NavDropdown.Item
            data-language-code={lngCode}
            key={lngCode}
            lang={lngCode}
            aria-label={lngName}
            active={isCurrent}
            aria-current={isCurrent ? "true" : undefined}
            onClick={setLanguageFun(lngCode)}
          >
            {lngName}
          </NavDropdown.Item>
        );
      })}
    </NavDropdown>
  );
};

export const NavBanner = () => {
  const { t } = useTranslation("navbanner");
  const [menuIsExpanded, setMenuIsExpanded] = useState(false);
  const menuRef = React.useRef<HTMLButtonElement>(null);
  const mainMenuId = useId();
  const requestFocus = useJrEditActions((a) => a.requestFocus);

  useEffect(() => {
    const menuDiv = menuRef.current;
    if (menuDiv == null) return;

    let resizeObserver: ResizeObserver | null = new ResizeObserver(() => {
      const menuDisplay = window
        .getComputedStyle(menuDiv)
        .getPropertyValue("display");

      if (menuIsExpanded && menuDisplay === "none") {
        setMenuIsExpanded(false);
      }
    });

    resizeObserver.observe(menuDiv);

    return () => {
      resizeObserver?.disconnect();
      resizeObserver = null;
    };
  });

  const ulClass = classNames("main-navmenu", { menuIsExpanded });
  const toggleMenu = () => {
    setMenuIsExpanded(!menuIsExpanded);
  };

  const collapseMenuOnEscape = (event: React.KeyboardEvent) => {
    if (!menuIsExpanded || event.key !== "Escape") {
      return;
    }
    // Leave Escape within an open dropdown to the dropdown, which closes
    // just itself.  It listens on the document, so only sees the event
    // after us, which is why we can't check event.defaultPrevented.
    const target = event.target as Element;
    if (target.closest(".dropdown.show") != null) {
      return;
    }
    setMenuIsExpanded(false);
    menuRef.current?.focus();
  };

  const onContactClick = (event: React.MouseEvent) => {
    setMenuIsExpanded(false);

    // Leave focus alone if the link is opening in a new tab or window.
    const isModified =
      event.ctrlKey || event.metaKey || event.shiftKey || event.altKey;
    if (!isModified) {
      requestFocus("contact-info");
    }
  };

  const burgerIcon: IconProp = menuIsExpanded ? "xmark" : "bars";
  const burgerClass = classNames(
    "burger-menu",
    menuIsExpanded ? "is-expanded" : "is-collapsed"
  );

  return (
    <div className="NavBar">
      <nav
        className="NavBarContent"
        aria-label={t("nav.label")}
        onKeyDown={collapseMenuOnEscape}
      >
        <ul className="title-and-language">
          <li>
            <Link to="/">
              <img className="home-link" src={pytchLogo} alt="Pytch Logo" />
            </Link>
          </li>
          <li>
            <NavbarLanguageChooser />
          </li>
        </ul>
        <button
          className={burgerClass}
          onClick={toggleMenu}
          ref={menuRef}
          aria-label={t("burger-menu.label")}
          aria-expanded={menuIsExpanded}
          aria-controls={mainMenuId}
        >
          <FontAwesomeIcon icon={burgerIcon} />
        </button>
        <ul id={mainMenuId} className={ulClass}>
          <li>
            <a href={pytchResearchSiteUrl}>
              About
              <ExternalLinkIndicator />
            </a>
          </li>
          <li>
            <a href={`${pytchResearchSiteUrl}lesson-plans`}>
              Lesson plans
              <ExternalLinkIndicator />
            </a>
          </li>
          <li>
            <a href={withinSite("/doc/index.html")}>Help</a>
          </li>
          <li>
            <NavDropdown title="Explore" id="nav-explore-dropdown">
              <NavDropdown.Item as={Link} to={"/tutorials/"}>
                Tutorials
              </NavDropdown.Item>
              <NavDropdown.Item as={Link} to={"/demos/"}>
                Demos
              </NavDropdown.Item>
            </NavDropdown>
          </li>
          <li>
            <Link to="/my-projects/">My projects</Link>
          </li>
          <li>
            <Link
              className="contact-us-link"
              to="/#contact-info"
              onClick={onContactClick}
            >
              <FontAwesomeIcon icon={["far", "envelope"]} aria-hidden="true" />
              <span className="visually-hidden">{t("contact-link.label")}</span>
            </Link>
          </li>
        </ul>
      </nav>
    </div>
  );
};

/** The `InertNavBanner` can be used when we want something across the
 * top, but where the user should not be able to router-navigate
 * anywhere.  (A true navigation is OK, which we allow via <a>.)  Used
 * in the "start tutorial at chapter" pseudo-modal flow. */
export const InertNavBanner = () => {
  return (
    <div className="NavBar inert">
      <div className="NavBarContent">
        <div className="title-and-version" style={{ margin: "auto" }}>
          <a href={envVarOrDefault("BASE_URL", "https://pytch.org/")}>
            <img className="home-link" src={pytchLogo} alt="Pytch Logo" />
          </a>
        </div>
      </div>
    </div>
  );
};
