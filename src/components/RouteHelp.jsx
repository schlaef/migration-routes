import React, { useRef, useState } from "react";
import useCalciteEvent from "./useCalciteEvent.js";
import { useTranslation } from "react-i18next";
import { STARTING_POINTS } from "../starting-points.js";
import {
  HELP_STAGES,
  IOM_REGIONS,
  getAllowedReferenceLayers,
  getIomRegionForStartingPoint,
  isStageUnlocked
} from "../reference-layers.js";

const sourceLinks = {
  border: "https://www.rescue.org/uk/article/why-cant-refugees-and-asylum-seekers-travel-freely-safety-understanding-power-passports",
  eu: "https://eur-lex.europa.eu/eli/reg/2024/1351/oj/eng",
  iom: "https://dtm.iom.int/"
};

function LayerCheckbox({ checked, disabled, label, describedBy, onChange }) {
  const ref = useRef(null);
  useCalciteEvent(ref, "calciteCheckboxChange", (event) => onChange(event.target.checked));
  return (
    <calcite-label layout="inline" style={{ fontWeight: 600, marginBottom: 0 }}>
      <calcite-checkbox
        ref={ref}
        checked={checked ? true : undefined}
        disabled={disabled ? true : undefined}
        aria-describedby={describedBy}
      />
      {label}
    </calcite-label>
  );
}

function RegionSelect({ value, label, onChange, t }) {
  const ref = useRef(null);
  useCalciteEvent(ref, "calciteSelectChange", (event) => onChange(event.target.value));
  return (
    <calcite-label style={{ marginBottom: 0 }}>
      {label}
      <calcite-select ref={ref} scale="s" label={label} value={value}>
        {IOM_REGIONS.map((region) => (
          <calcite-option key={region} value={region} selected={region === value ? true : undefined}>
            {t(`routeHelp.iomRegions.${region}`)}
          </calcite-option>
        ))}
      </calcite-select>
    </calcite-label>
  );
}

export default function RouteHelp({
  visibility,
  availability,
  helpLevel = 2,
  usedHelp = {},
  onVisibilityChange,
  onStartingPointChange
}) {
  const { t } = useTranslation();
  const [startingPoint, setStartingPoint] = useState("");
  const startSelectRef = useRef(null);
  useCalciteEvent(startSelectRef, "calciteSelectChange", (event) => {
    if (event.target.value) chooseStartingPoint(event.target.value);
  });
  const allowed = getAllowedReferenceLayers(helpLevel);
  const stages = [...new Set(allowed.map((key) => HELP_STAGES[key]))].sort();

  const chooseStartingPoint = (id) => {
    setStartingPoint(id);
    onStartingPointChange(id);
    // Pre-select the matching real routes, without switching them on.
    if (allowed.includes("iom")) {
      const point = STARTING_POINTS.find((entry) => entry.id === id);
      onVisibilityChange("iomRegion", getIomRegionForStartingPoint(point));
    }
  };

  const renderLayer = (key) => {
    const locked = !isStageUnlocked(key, usedHelp);
    const unavailable = availability && !availability[key];

    return (
      <div key={key} style={{ marginBottom: "0.75rem" }}>
        <LayerCheckbox
          checked={Boolean(visibility[key])}
          disabled={!availability?.[key] || locked}
          label={t(`routeHelp.${key}Title`)}
          describedBy={`route-help-${key}`}
          onChange={(checked) => onVisibilityChange(key, checked)}
        />
        {locked ? (
          <p id={`route-help-${key}`} style={{ margin: "0.3rem 0 0", color: "var(--calcite-color-text-2)" }}>
            {t("routeHelp.locked")}
          </p>
        ) : (
          <p id={`route-help-${key}`} style={{ margin: "0.3rem 0 0" }}>
            {t(`routeHelp.${key}Description`)}
          </p>
        )}
        {key === "iom" && !locked && visibility.iom && (
          <div style={{ margin: "0.5rem 0 0" }}>
            <RegionSelect
              value={visibility.iomRegion || "all"}
              label={t("routeHelp.iomRegion")}
              onChange={(region) => onVisibilityChange("iomRegion", region)}
              t={t}
            />
            {visibility.iomRegion && visibility.iomRegion !== "all" && (
              <p style={{ margin: "0.4rem 0 0" }}>{t(`routeHelp.iomRegionDescriptions.${visibility.iomRegion}`)}</p>
            )}
          </div>
        )}
        {unavailable && (
          <p style={{ margin: "0.25rem 0 0", color: "var(--calcite-color-text-2)" }}>
            {t("routeHelp.unavailable")}
          </p>
        )}
        <a href={sourceLinks[key]} target="_blank" rel="noopener noreferrer">
          {t(`routeHelp.${key}Source`)}
        </a>
      </div>
    );
  };

  return (
    <>
    <div style={{ marginBottom: "1rem", fontSize: "0.85rem", lineHeight: "1.5" }}>
      <p id="route-starting-point-description" style={{ margin: "0 0 0.5rem" }}>
        <strong style={{ display: "block" }}>{t("routeHelp.startingPoint")}</strong>
        {t("routeHelp.startingPointDescription")}
      </p>
      <div style={{ display: "flex", alignItems: "center", gap: "0.25rem" }}>
        <calcite-select
          ref={startSelectRef}
          scale="s"
          label={t("routeHelp.startingPoint")}
          aria-describedby="route-starting-point-description"
          disabled={!availability ? true : undefined}
          style={{ flex: "1 1 auto", minWidth: 0 }}
        >
          <calcite-option value="" disabled selected={startingPoint === "" ? true : undefined}>
            {t("routeHelp.chooseStartingPoint")}
          </calcite-option>
          {["africa", "east"].map((region) => (
            <calcite-option-group key={region} label={t(`startingPoints.${region}`)}>
              {STARTING_POINTS.filter((point) => point.region === region).map((point) => (
                <calcite-option key={point.id} value={point.id} selected={startingPoint === point.id ? true : undefined}>
                  {t(`startingPoints.${point.id}`)}
                </calcite-option>
              ))}
            </calcite-option-group>
          ))}
        </calcite-select>
        <calcite-action
          icon="locate"
          text={t("routeHelp.recenter")}
          title={t("routeHelp.recenter")}
          disabled={!availability || !startingPoint ? true : undefined}
          onClick={() => onStartingPointChange(startingPoint)}
        />
      </div>
    </div>
    {allowed.length > 0 && (
    <calcite-block collapsible heading={t("routeHelp.title")} icon-start="layers" style={{ marginBottom: "1rem" }}>
      <div style={{ fontSize: "0.85rem", lineHeight: "1.5" }}>
        <p style={{ margin: "0 0 0.75rem" }}>{t("routeHelp.introduction")}</p>
        {stages.map((stage) => (
          <section key={stage} aria-labelledby={`route-help-stage-${stage}`}>
            <h3
              id={`route-help-stage-${stage}`}
              style={{ fontSize: "0.85rem", margin: "0.75rem 0 0.5rem", color: "var(--calcite-color-text-2)" }}
            >
              {t(`routeHelp.stage${stage}`)}
            </h3>
            {allowed.filter((key) => HELP_STAGES[key] === stage).map(renderLayer)}
          </section>
        ))}
        {!availability && <p style={{ margin: 0 }}>{t("routeHelp.loading")}</p>}
      </div>
    </calcite-block>
    )}
    </>
  );
}
