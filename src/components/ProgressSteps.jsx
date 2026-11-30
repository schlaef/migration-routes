import React from "react";
import { useTranslation } from "react-i18next";
import { STEPS, getCurrentStep } from "../progress-steps.js";

/**
 * Display-only step indicator (calcite-stepper) with one short hint for the current step.
 * It follows the app state automatically and is not clickable.
 */
export default function ProgressSteps({ startingPointChosen, routeCount, hasAnalysis }) {
  const { t } = useTranslation();
  const current = getCurrentStep({ startingPointChosen, routeCount, hasAnalysis });
  const currentIndex = STEPS.indexOf(current);

  return (
    <div style={{ marginBottom: "1rem" }}>
      <calcite-stepper
        layout="horizontal"
        numbered
        scale="s"
        aria-label={t("steps.label")}
        // Display only: the steps follow the app state, they are not navigation.
        style={{ pointerEvents: "none" }}
      >
        {STEPS.map((step, index) => (
          <calcite-stepper-item
            key={step}
            heading={t(`steps.${step}.title`)}
            selected={index === currentIndex ? true : undefined}
            complete={index < currentIndex ? true : undefined}
          />
        ))}
      </calcite-stepper>
      <p aria-live="polite" style={{ margin: "0.5rem 0 0", fontSize: "0.85rem", lineHeight: "1.5" }}>
        {t(`steps.${current}.hint`)}
      </p>
    </div>
  );
}
