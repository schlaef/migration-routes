import React from "react";
import { useTranslation } from "react-i18next";

/**
 * "The phone here": where a mobile phone helps people on the move with this
 * danger, and where it fails. Texts: phone.categories.<category> in the locale files.
 */
export function getPhoneCategory(descriptionKey) {
  const prefix = "categoryDescriptions.";
  return descriptionKey?.startsWith(prefix) ? descriptionKey.slice(prefix.length) : "general";
}

export default function PhoneNote({ descriptionKey }) {
  const { t } = useTranslation();
  const category = getPhoneCategory(descriptionKey);
  const base = `phone.categories.${category}`;

  return (
    <calcite-notice open kind="brand" icon="mobile" scale="s" width="full" style={{ margin: "0.5rem 0" }}>
      <div slot="title">{t("phone.heading")}</div>
      <div slot="message" style={{ lineHeight: "1.5" }}>
        <p style={{ margin: "0 0 0.25rem" }}>
          <strong>{t("phone.helps")}</strong> {t(`${base}.helps`)}
        </p>
        <p style={{ margin: 0 }}>
          <strong>{t("phone.fails")}</strong> {t(`${base}.fails`)}
        </p>
      </div>
    </calcite-notice>
  );
}
