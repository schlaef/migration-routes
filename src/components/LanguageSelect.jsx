import React, { useRef } from "react";
import { useTranslation } from "react-i18next";
import useCalciteEvent from "./useCalciteEvent.js";

const LANGUAGES = [
  ["de", "Deutsch"],
  ["fr", "Français"],
  ["it", "Italiano"],
  ["en", "English"]
];

/**
 * Language selector for panel headers.
 */
export default function LanguageSelect() {
  const { t, i18n } = useTranslation();
  const ref = useRef(null);
  useCalciteEvent(ref, "calciteSelectChange", (event) => i18n.changeLanguage(event.target.value));
  const current = i18n.resolvedLanguage || "en";

  return (
    <calcite-select ref={ref} scale="s" value={current} aria-label={t("analysis.language")} title={t("analysis.language")}>
      {LANGUAGES.map(([code, name]) => (
        <calcite-option key={code} value={code} selected={current === code ? true : undefined}>
          {name}
        </calcite-option>
      ))}
    </calcite-select>
  );
}
