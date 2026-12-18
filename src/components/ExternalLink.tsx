import React from "react";
import { useStoreState } from "../store";
import { useRunFlow } from "../model";
import { urlIsUnavailable } from "../model/external-sites";
import { ExternalLinkIndicator } from "./decorations";

type ExternalLinkProps = React.PropsWithChildren<{ href: string }>;

/** A link to a page on another site, marked with an indicator saying
 * so.  If that site is currently marked as unavailable, clicking the
 * link shows a modal saying so, instead of following the link. */
export const ExternalLink: React.FC<ExternalLinkProps> = ({
  href,
  children,
}) => {
  const fetchState = useStoreState(
    (state) => state.externalSites.contentFetchState
  );
  const runUnavailableFlow = useRunFlow((f) => f.externalSiteUnavailableFlow);

  const onClick: React.MouseEventHandler = (event) => {
    if (urlIsUnavailable(fetchState, href)) {
      event.preventDefault();
      runUnavailableFlow({ hostname: new URL(href).hostname });
    }
  };

  return (
    <a href={href} onClick={onClick}>
      {children}
      <ExternalLinkIndicator />
    </a>
  );
};
