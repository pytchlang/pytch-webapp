import React, { PropsWithChildren } from "react";
import classNames from "classnames";
import { kOpensInNewTabHintClass } from "../utils";
import { useOpensInNewTabHint } from "./Junior/hooks";

type NewTabLinkProps = PropsWithChildren<{ href: string }>;

/** A link which opens in a new tab, with a visually-hidden hint saying
 * so.  For links within rendered content (a demo, or a tutorial), see
 * instead `makeLinksOpenInNewTab()`. */
export const NewTabLink: React.FC<NewTabLinkProps> = ({ href, children }) => {
  const hint = useOpensInNewTabHint();

  // Leading space to separate the hint from the link's own text in its
  // accessible name.
  return (
    <a href={href} target="_blank" rel="noreferrer">
      {children}
      <span
        className={classNames("visually-hidden", kOpensInNewTabHintClass)}
        lang={hint.lang}
      >
        {` ${hint.text}`}
      </span>
    </a>
  );
};
