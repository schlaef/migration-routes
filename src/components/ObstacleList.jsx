import React from "react";
import { useTranslation } from "react-i18next";

const rowStyle = {
  fontSize: "0.8rem",
  lineHeight: "1.45",
  padding: "0.3rem 0.25rem",
  borderBottom: "1px solid var(--calcite-color-border-3, #f0f0f0)",
  // Hovering a row highlights the obstacle on the map; the cursor signals that something happens.
  cursor: "pointer"
};

/**
 * Compact list of the obstacles of one category: only the name; obstacles with a description
 * or perspective note can be expanded (arrow). Hover or keyboard focus highlights the obstacle
 * on the map.
 */
export default function ObstacleList({ obstacles, onObstacleHover, getPerspective }) {
  const { t } = useTranslation();

  return (
    <div style={{ display: "flex", flexDirection: "column", marginTop: "0.5rem" }}>
      {obstacles.map((obstacle, index) => {
        const perspective = obstacle.perspectiveNote ? getPerspective(obstacle) : "";
        const hasDetails = Boolean(obstacle.description || perspective);
        const name = obstacle.title || t("analysis.unnamedObstacle", { number: index + 1 });
        const highlight = {
          onMouseEnter: () => onObstacleHover?.(obstacle),
          onMouseLeave: () => onObstacleHover?.(null),
          onFocus: () => onObstacleHover?.(obstacle),
          onBlur: () => onObstacleHover?.(null)
        };
        const key = obstacle.id || `${name}-${index}`;

        if (!hasDetails) {
          return (
            <div key={key} tabIndex={0} title={t("analysis.highlightHint")} style={{ ...rowStyle, fontWeight: 600 }} {...highlight}>
              {name}
            </div>
          );
        }

        return (
          <details key={key} style={rowStyle} {...highlight}>
            <summary title={t("analysis.highlightHint")} style={{ fontWeight: 600, cursor: "pointer" }}>
              {name}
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
