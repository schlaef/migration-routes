import React, { useState } from "react";
import { useTranslation } from "react-i18next";

// Same colours as the obstacle highlight on the map (see highlightObstacle in MapContainer.jsx),
// so the row and the map marking visibly belong together.
const HIGHLIGHT_FILL = "rgba(255, 215, 0, 0.18)";
const HIGHLIGHT_EDGE = "rgb(255, 190, 0)";

function rowStyle(active) {
  return {
    fontSize: "0.8rem",
    lineHeight: "1.45",
    padding: "0.3rem 0.4rem",
    borderBottom: "1px solid var(--calcite-color-border-3, #f0f0f0)",
    borderLeft: `3px solid ${active ? HIGHLIGHT_EDGE : "transparent"}`,
    backgroundColor: active ? HIGHLIGHT_FILL : "transparent",
    transition: "background-color 120ms ease, border-color 120ms ease",
    // Hovering a row highlights the obstacle on the map; the cursor signals that something happens.
    cursor: "pointer"
  };
}

function MapIcon({ active, label }) {
  return (
    <calcite-icon
      icon="pin"
      scale="s"
      aria-hidden="true"
      title={label}
      style={{ flex: "none", color: active ? HIGHLIGHT_EDGE : "var(--calcite-color-text-3)" }}
    />
  );
}

/**
 * Compact list of the obstacles of one category: only the name; obstacles with a description
 * or perspective note can be expanded (arrow). Hover or keyboard focus highlights the obstacle
 * on the map; the row is tinted in the map's highlight colour and shows a map pin.
 */
export default function ObstacleList({ obstacles, onObstacleHover, getPerspective }) {
  const { t } = useTranslation();
  const [activeKey, setActiveKey] = useState(null);
  const hint = t("analysis.highlightHint");

  return (
    <div style={{ display: "flex", flexDirection: "column", marginTop: "0.5rem" }}>
      {obstacles.map((obstacle, index) => {
        const perspective = obstacle.perspectiveNote ? getPerspective(obstacle) : "";
        const hasDetails = Boolean(obstacle.description || perspective);
        const name = obstacle.title || t("analysis.unnamedObstacle", { number: index + 1 });
        const key = obstacle.id || `${name}-${index}`;
        const active = activeKey === key;
        const activate = () => {
          setActiveKey(key);
          onObstacleHover?.(obstacle);
        };
        const deactivate = () => {
          setActiveKey((current) => (current === key ? null : current));
          onObstacleHover?.(null);
        };
        const highlight = { onMouseEnter: activate, onMouseLeave: deactivate, onFocus: activate, onBlur: deactivate };
        const nameLine = (
          <>
            <span style={{ fontWeight: 600, flex: "1 1 auto" }}>{name}</span>
            <MapIcon active={active} label={hint} />
          </>
        );

        if (!hasDetails) {
          return (
            <div
              key={key}
              tabIndex={0}
              title={hint}
              style={{ ...rowStyle(active), display: "flex", alignItems: "center", gap: "0.4rem" }}
              {...highlight}
            >
              {nameLine}
            </div>
          );
        }

        return (
          <details key={key} style={rowStyle(active)} {...highlight}>
            <summary title={hint} style={{ cursor: "pointer" }}>
              <span style={{ display: "inline-flex", alignItems: "center", gap: "0.4rem", width: "calc(100% - 1.2rem)", verticalAlign: "middle" }}>
                {nameLine}
              </span>
            </summary>
            {obstacle.description && (
              <p style={{ margin: "0.25rem 0 0", color: "var(--calcite-color-text-2)" }}>{obstacle.description}</p>
            )}
            {perspective && (
              <p style={{ margin: "0.25rem 0 0", fontStyle: "italic", color: "var(--calcite-color-text-2)" }}>
                <strong>{t("analysis.perspective")}</strong> {perspective}
              </p>
            )}
          </details>
        );
      })}
    </div>
  );
}
