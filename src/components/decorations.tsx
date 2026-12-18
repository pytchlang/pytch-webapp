import React from "react";
import { EmptyProps } from "../utils";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import "./decorations.scss";

export const DecorativeUnderscore: React.FC<EmptyProps> = () => (
  <span aria-hidden={true}>_</span>
);

export const ExternalLinkIndicator: React.FC<EmptyProps> = () => {
  return (
    <FontAwesomeIcon
      className="ExternalLinkIndicator"
      icon="arrow-up-right-from-square"
    />
  );
};
