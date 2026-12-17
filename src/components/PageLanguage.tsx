import React, { useEffect } from "react";
import { EmptyProps } from "../utils";
import { useUiLangAttribute } from "./Junior/hooks";

/** Keep the `lang` attribute of the page's `<html>` element the same as
 * the current UI language, so that, e.g., screen readers use the right
 * pronunciation.  Render nothing. */
export const PageLanguage: React.FC<EmptyProps> = () => {
  const uiLang = useUiLangAttribute();

  useEffect(() => {
    if (uiLang != null) {
      document.documentElement.lang = uiLang;
    }
  }, [uiLang]);

  return null;
};
