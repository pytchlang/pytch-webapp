import React, { useRef } from "react";
import { Trans, useTranslation } from "react-i18next";
import { EmptyProps } from "../../utils";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { MaybeSeizeFocus } from "../MaybeSeizeFocus";
import "./ContactInvitation.scss";

export const ContactInvitation: React.FC<EmptyProps> = () => {
  const { t } = useTranslation("welcome");
  const divRef = useRef<HTMLDivElement>(null);

  return (
    <div
      id="contact-info"
      className="ContactInvitation"
      tabIndex={-1}
      ref={divRef}
    >
      {/* The navbar's "contact" link requests focus.  A plain visit to
       * "/#contact-info" scrolls here but leaves focus alone. */}
      <MaybeSeizeFocus target="contact-info" targetRef={divRef} />
      <p className="mail-icon">
        <a href="mailto:info@pytch.org">
          <FontAwesomeIcon icon={["far", "envelope"]} aria-hidden="true" />
          <span className="visually-hidden">
            {t("contact-email-icon.aria-label")}
          </span>
        </a>
      </p>
      <p className="content-text">
        <Trans
          ns="welcome"
          i18nKey="contact-invitation"
          components={{
            emailLink: <a href="mailto:info@pytch.org">info@pytch.org</a>,
          }}
        />
      </p>
    </div>
  );
};
