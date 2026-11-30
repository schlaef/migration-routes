import React, { useState } from "react";
import { useTranslation } from "react-i18next";
import { getLocalizedDescription } from "../analyzer.js";

// Same colours as the obstacle highlight on the map (see highlightObstacle in MapContainer.jsx),
// so the row and the map marking visibly belong together.
const HIGHLIGHT_FILL = "rgba(255, 215, 0, 0.18)";
const HIGHLIGHT_EDGE = "rgb(255, 190, 0)";

/**
 * Compact list of the obstacles of one category (calcite-list): only the name; obstacles with a
 * description or perspective note can be expanded. Hover or keyboard focus highlights the obstacle
 * on the map; the row is tinted in the map's highlight colour and its map pin turns yellow.
 */
export default function ObstacleList({ obstacles, onObstacleHover, getPerspective }) {
  const { t, i18n } = useTranslation();
  const [activeKey, setActiveKey] = useState(null);
  const [openKeys, setOpenKeys] = useState(() => new Set());
  const toggle = (key) =>
    setOpenKeys((current) => {
      const next = new Set(current);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });
  const hint = t("analysis.highlightHint");

  return (
    <calcite-list label={t("analysis.obstacles")} selection-mode="none" scale="s" style={{ marginTop: "0.5rem" }}>
      {obstacles.map((obstacle, index) => {
        const perspective = obstacle.perspectiveNote ? getPerspective(obstacle) : "";
        const description = getLocalizedDescription(obstacle, i18n.resolvedLanguage);
        const hasDetails = Boolean(description || perspective);
        const name = obstacle.title || t("analysis.unnamedObstacle", { number: index + 1 });
        const key = obstacle.id || `${name}-${index}`;
        const active = activeKey === key;
        const open = openKeys.has(key);
        const activate = () => {
          setActiveKey(key);
          onObstacleHover?.(obstacle);
        };
        const deactivate = () => {
          setActiveKey((current) => (current === key ? null : current));
          onObstacleHover?.(null);
        };

        return (
          <calcite-list-item
            key={key}
            label={name}
            title={hint}
            onMouseEnter={activate}
            onMouseLeave={deactivate}
            onFocus={activate}
            onBlur={deactivate}
            style={{
              cursor: "pointer",
              boxShadow: `inset 3px 0 0 ${active ? HIGHLIGHT_EDGE : "transparent"}`,
              "--calcite-list-background-color": active ? HIGHLIGHT_FILL : undefined,
              "--calcite-list-background-color-hover": HIGHLIGHT_FILL
            }}
          >
            <calcite-icon
              slot="content-end"
              icon="pin"
              scale="s"
              aria-hidden="true"
              style={{ color: active ? HIGHLIGHT_EDGE : "var(--calcite-color-text-3)" }}
            />
            {hasDetails && (
              <calcite-action
                slot="actions-end"
                icon={open ? "chevron-up" : "chevron-down"}
                text={open ? t("analysis.collapseDetails") : t("analysis.expandDetails")}
                title={open ? t("analysis.collapseDetails") : t("analysis.expandDetails")}
                scale="s"
                aria-expanded={open ? "true" : "false"}
                onClick={() => toggle(key)}
              />
            )}
            {hasDetails && open && (
              <div slot="content-bottom" style={{ fontSize: "0.8rem", lineHeight: "1.45", padding: "0 0.75rem 0.5rem" }}>
                {description && (
                  <p style={{ margin: 0, color: "var(--calcite-color-text-2)" }}>{description}</p>
                )}
                {perspective && (
                  <p style={{ margin: "0.25rem 0 0", fontStyle: "italic", color: "var(--calcite-color-text-2)" }}>
                    <strong>{t("analysis.perspective")}</strong> {perspective}
                  </p>
                )}
              </div>
            )}
          </calcite-list-item>
        );
      })}
    </calcite-list>
  );
}
