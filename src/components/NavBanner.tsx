import React, { useEffect, useState } from "react";
import { envVarOrDefault, withinSite } from "../env-utils";
import { Link } from "./LinkWithinApp";
import { pytchResearchSiteUrl } from "../constants";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import classNames from "classnames";

import "../pytch-navbar.scss";
import { IconProp } from "@fortawesome/fontawesome-svg-core";

import pytchLogo from "../images/pytch.png";
import { ExternalLinkIndicator } from "./decorations";
import {Button, NavDropdown } from "react-bootstrap";
import { useI18nResolvedLanguage, useSetLanguageFun } from "./Junior/hooks";
import {
  kLanguagePreferenceOrder,
  languageDisplayName,
} from "../model/languages";
import { EmptyProps } from "../utils";
import { useTranslation } from "react-i18next";
import {useStoreActions, useStoreState} from "../store";
import {cloudUser, getUserProfile, signOutUser} from "../model/cloud-storage";
import {useNavigate} from "react-router-dom";

const NavbarLanguageChooser: React.FC<EmptyProps> = () => {
  const { t } = useTranslation("ide");
  const resolvedLanguage = useI18nResolvedLanguage();
  const setLanguageFun = useSetLanguageFun();

  // Re-use translation for the IDE's language-chooser header.
  return (
    <NavDropdown
      aria-label={t("language-chooser.header")}
      className="NavbarLanguageChooser"
      title={<FontAwesomeIcon icon="language" />}
    >
      {kLanguagePreferenceOrder.map((lngCode) => {
        const lngName = languageDisplayName(lngCode);
        return (
          <NavDropdown.Item
            data-language-code={lngCode}
            key={lngCode}
            aria-label={lngName}
            active={lngCode === resolvedLanguage}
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
  const [menuIsExpanded, setMenuIsExpanded] = useState(false);
  const menuRef = React.useRef<HTMLDivElement>(null);

  const cloudUsername = useStoreState((state) => state.cloudUser.username);
  const setUsername = useStoreActions(
      (actions) => actions.cloudUser.setUsername
  );

  const cloudUserId = useStoreState((state) => state.cloudUser.id);
  const setCloudUserId = useStoreActions(
      (actions) => actions.cloudUser.setId
  );

  const cloudUserDto = useStoreState((state) => state.cloudUser.dto);
  const setCloudUserDto = useStoreActions((actions) => actions.cloudUser.setDto);

  async function getUsername() {
    const data = await getUserProfile();
    console.log("profile", data);
    setUsername(data.username);
    setCloudUserId(data.id);
  }

  const loadUser = useStoreActions(
      (actions) => actions.cloudUser.loadUser
  );

  useEffect(() => {
    /*if ((!cloudUsername || !cloudUserId)) {
      getUsername();
    }*/
    if (cloudUserDto === undefined) {
      loadUser();
    }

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

  const burgerIcon: IconProp = menuIsExpanded ? "xmark" : "bars";
  const burgerClass = classNames(
    "burger-menu",
    menuIsExpanded ? "is-expanded" : "is-collapsed"
  );

  const navigate = useNavigate();

  return (
    <div className="NavBar">
      <div className="NavBarContent">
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
        <div className={burgerClass} onClick={toggleMenu} ref={menuRef}>
          <FontAwesomeIcon icon={burgerIcon} />
        </div>
        <ul className={ulClass}>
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
            <NavDropdown title="Explore" id="basic-nav-dropdown">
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
              onClick={() => setMenuIsExpanded(false)}
            >
              <FontAwesomeIcon icon={["far", "envelope"]} />
            </Link>
          </li>
            {
              cloudUserDto ?
                  <li>
                    <NavDropdown title={
                        (
                            <Link to={"/profile"}>
                              <FontAwesomeIcon icon={"circle-user"} size={"lg"} className={"m-0 me-1"} />
                              { cloudUsername }
                            </Link>
                        )
                    } id="basic-nav-dropdown">
                      <NavDropdown.Item as={Button} onClick={() => {
                        signOutUser();
                        setCloudUserId(undefined);
                        setCloudUserDto(null);
                        navigate("/");
                      }}>
                        Sign out
                      </NavDropdown.Item>
                    </NavDropdown>

                  </li>
                  :
                  (
                      <>
                        <li className={"signin-link"}>
                          <Link
                              to={"/sign-in"}
                              className={"border border-white rounded-pill px-3 py-2 bg-white"}
                              style={{color: "#265378"}}
                          >
                            Sign in
                          </Link>
                        </li>
                        <li>

                          <Link
                              to={"/sign-up"}
                              className={"border border-white rounded-pill px-3 py-2 text-white"}
                              style={{color: "#265378"}}
                          >
                            Create an account
                          </Link>
                        </li>
                      </>
                  )
            }

        </ul>
      </div>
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
            <img
              className="home-link"
              src={pytchLogo}
              alt="Pytch Logo"
              height="70"
            />
          </a>
        </div>
      </div>
    </div>
  );
};
