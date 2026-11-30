import React, { useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import categoryImages from "../assets/media/manifest.json";
import { getCategoryImages } from "../category-images.js";
import categoryVideos from "../assets/media/videos.json";
import { getCategoryVideos, localizeText } from "../category-videos.js";
import LicenceNotice from "./LicenceNotice.jsx";
import CategoryVideo from "./CategoryVideo.jsx";
import WorkRoutes from "./WorkRoutes.jsx";
import ProgressSteps from "./ProgressSteps.jsx";
import PhoneNote, { getPhoneCategory } from "./PhoneNote.jsx";
import ObstacleList from "./ObstacleList.jsx";
import { getWorkRoute } from "../work-routes.js";
import RouteHelp from "./RouteHelp.jsx";
import { HELP_STAGES, getHighestHelpStage } from "../reference-layers.js";

export default function AnalysisPanel({
  analysis,
  analyzing,
  config,
  onClose,
  onOpenGuide,
  onObstacleHover,
  referenceLayers,
  referenceLayerAvailability,
  helpLevel,
  usedHelp,
  onReferenceLayerChange,
  onStartingPointChange,
  onShowWorkRoute,
  routeCount = 0,
  startingPointId = null
}) {
  const { t, i18n } = useTranslation();
  const [workRouteId, setWorkRouteId] = useState(null);
  const showWorkRoutes = config.showWorkRoutes !== false;

  // Hide the work route when the analysis is cleared or work routes are disabled.
  useEffect(() => {
    if (!analysis || !showWorkRoutes) setWorkRouteId(null);
  }, [analysis, showWorkRoutes]);

  // Draw (or remove) the selected work route; redraw labels when the language changes.
  useEffect(() => {
    const route = getWorkRoute(workRouteId);
    const labels = route
      ? route.stations.map((station) => t(`workRoutes.${route.id}.stations.${station.id}.name`))
      : [];
    onShowWorkRoute?.(route, labels);
  }, [workRouteId, i18n.resolvedLanguage, onShowWorkRoute, t]);
  const languageSelectRef = useRef(null);

  useEffect(() => {
    const languageSelect = languageSelectRef.current;
    if (!languageSelect) return;

    const handleLanguageChange = (event) => {
      i18n.changeLanguage(event.target.value);
    };

    languageSelect.addEventListener("calciteSelectChange", handleLanguageChange);
    return () => languageSelect.removeEventListener("calciteSelectChange", handleLanguageChange);
  }, [i18n]);

  const feedback = analysis?.perspectiveFeedback;
  const genericQuestions = (
    feedback?.reflectionQuestionKeys || feedback?.reflectionQuestions || []
  ).map((item) => (feedback?.reflectionQuestionKeys ? t(item) : item));
  // Personal questions about the student's own route come first, then the general ones.
  const routeDangers = (feedback?.categories || []).map((cat) =>
    t(`categoryNames.${getPhoneCategory(cat.descriptionKey)}`, { defaultValue: cat.name })
  );
  const reflectionQuestions = [
    routeDangers.length > 0
      ? t("reflection.routeQuestion", { dangers: routeDangers.join(", ") })
      : t("reflection.noDangerQuestion"),
    ...(showWorkRoutes ? [t("reflection.worksQuestion")] : []),
    t("reflection.phoneQuestion"),
    ...genericQuestions
  ];

  const getObstaclePerspective = (obstacle) =>
    t(`obstaclePerspectives.${obstacle.id}`, { defaultValue: obstacle.perspectiveNote });

  const getHelpUsedLabels = (help = {}) =>
    Object.keys(HELP_STAGES)
      .filter((key) => help?.[key])
      .map((key) => t(`routeHelp.${key}Title`));

  return (
    <calcite-panel
      heading={t("analysis.title")}
      description={
        analysis
          ? t("analysis.description", {
              count: analysis.obstacleCount,
              // Corridor width: the buffer applies on each side of the route.
              distance: config.bufferDistance * 2,
              unit: t(`units.${config.bufferUnit}`)
            })
          : t("analysis.subtitle")
      }
      style={{ height: "100%", display: "flex", flexDirection: "column" }}
    >
      <div slot="header-actions-end">
        <calcite-select
          ref={languageSelectRef}
          scale="s"
          value={i18n.resolvedLanguage || "en"}
          aria-label={t("analysis.language")}
          title={t("analysis.language")}
        >
          <calcite-option value="de" selected={i18n.resolvedLanguage === "de" ? true : undefined}>Deutsch</calcite-option>
          <calcite-option value="fr" selected={i18n.resolvedLanguage === "fr" ? true : undefined}>Français</calcite-option>
          <calcite-option value="it" selected={i18n.resolvedLanguage === "it" ? true : undefined}>Italiano</calcite-option>
          <calcite-option value="en" selected={i18n.resolvedLanguage === "en" ? true : undefined}>English</calcite-option>
        </calcite-select>
        {onClose && (
          <calcite-action
            text={t("analysis.closePanel")}
            icon="x"
            onClick={onClose}
            title={t("analysis.collapsePanel")}
          />
        )}
      </div>

      <div style={{ padding: "1rem", overflowY: "auto", flex: "1 1 auto" }}>
        {analyzing && (
          <calcite-scrim
            loading
            text={t("analysis.loading")}
          />
        )}

        <ProgressSteps
          startingPointChosen={Boolean(startingPointId)}
          routeCount={routeCount}
          hasAnalysis={Boolean(analysis)}
        />

        <RouteHelp
          visibility={referenceLayers}
          availability={referenceLayerAvailability}
          helpLevel={helpLevel}
          usedHelp={usedHelp}
          onVisibilityChange={onReferenceLayerChange}
          onStartingPointChange={onStartingPointChange}
        />

        {analysis && !analyzing && (
          <div style={{ display: "flex", flexDirection: "column", gap: "1rem" }}>
            {/*
            {(() => {
              const risk = analysis.perspectiveFeedback?.risk;
              const kind =
                analysis.totalWeight > config.riskThresholds.high
                  ? "danger"
                  : analysis.totalWeight > config.riskThresholds.moderate
                  ? "warning"
                  : analysis.totalWeight > config.riskThresholds.low
                  ? "brand"
                  : "info";

              return (
                <calcite-notice open kind={kind} icon="exclamation-mark-triangle">
                  <div slot="title" style={{ fontSize: "1.1rem", fontWeight: "600" }}>
                    {t("analysis.riskSummary", {
                      level: risk?.levelKey ? t(risk.levelKey) : risk?.level || t("analysis.complete"),
                      weight: analysis.totalWeight
                    })}
                  </div>
                  <div slot="message" style={{ marginTop: "0.4rem", lineHeight: "1.4" }}>
                    {risk?.descriptionKey ? t(risk.descriptionKey) : risk?.description}
                  </div>
                </calcite-notice>
              );
            })()}
            */}

            {/* Scaffolding used while drawing */}
            <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: "0.3rem", fontSize: "0.8rem" }}>
              <strong>{t("analysis.helpUsed")}</strong>
              {getHelpUsedLabels(analysis.helpUsed).length === 0 ? (
                <calcite-chip scale="s" appearance="outline">{t("analysis.noHelpUsed")}</calcite-chip>
              ) : (
                getHelpUsedLabels(analysis.helpUsed).map((label) => (
                  <calcite-chip key={label} scale="s" icon="layers">{label}</calcite-chip>
                ))
              )}
              {getHighestHelpStage(analysis.helpUsed) > 0 && (
                <span style={{ color: "var(--calcite-color-text-2)" }}>
                  ({t("analysis.helpStage", { stage: getHighestHelpStage(analysis.helpUsed) })})
                </span>
              )}
            </div>

            {/* Key figures: compact, side by side */}
            <div
              style={{
                display: "grid",
                gridTemplateColumns: "repeat(3, minmax(0, 1fr))",
                gap: "0.4rem"
              }}
            >
              {[
                {
                  key: "countries",
                  value: analysis.routeMetrics?.countryCount ?? "–",
                  label: t("analysis.countriesCrossed"),
                  title: analysis.routeMetrics?.countryCount == null ? t("analysis.countryCountUnavailable") : undefined
                },
                {
                  key: "length",
                  value: analysis.routeMetrics?.totalLengthKm != null ? `${Math.round(analysis.routeMetrics.totalLengthKm)} km` : "–",
                  label: t("analysis.routeLength")
                },
                { key: "obstacles", value: analysis.obstacleCount, label: t("analysis.obstacles") }
              ].map((metric) => (
                <calcite-tile
                  key={metric.key}
                  heading={String(metric.value)}
                  description={metric.label}
                  title={metric.title}
                  alignment="center"
                  scale="s"
                />
              ))}
            </div>

            {/* Tabs (Calcite manages the selected tab) */}
            <calcite-tabs className="analysis-tabs" layout="inline" bordered scale="m">
              <calcite-tab-nav slot="title-group">
                <calcite-tab-title selected tab="categories" icon-start="exclamation-mark-triangle">{t("analysis.categoriesTab")}</calcite-tab-title>
                {showWorkRoutes && <calcite-tab-title tab="works" icon-start="video">{t("workRoutes.tab")}</calcite-tab-title>}
                <calcite-tab-title tab="reflection" icon-start="speech-bubbles">{t("reflection.tab")}</calcite-tab-title>
              </calcite-tab-nav>

            {/* Tab 1: Dangers on the route, grouped by category (concrete experience first) */}
            <calcite-tab tab="categories">
              <div style={{ display: "flex", flexDirection: "column", gap: "0.5rem", paddingTop: "0.75rem" }}>
                {analysis.perspectiveFeedback?.categories?.length > 0 ? (
                  <p style={{ margin: 0, fontSize: "0.85rem", lineHeight: "1.5" }}>{t("phone.introduction")}</p>
                ) : (
                  <p style={{ margin: 0, color: "var(--calcite-color-text-2)", fontStyle: "italic" }}>
                    {t("analysis.noObstacles", {
                      // Corridor width: the buffer applies on each side of the route.
                      distance: config.bufferDistance * 2,
                      unit: t(`units.${config.bufferUnit}`)
                    })}
                  </p>
                )}
                {analysis.perspectiveFeedback?.categories?.map((cat, idx) => (
                  <calcite-card key={idx} style={{ width: "100%" }}>
                    <div slot="heading" style={{ fontSize: "0.9rem", fontWeight: "600" }}>
                      {t(`categoryNames.${getPhoneCategory(cat.descriptionKey)}`, { defaultValue: cat.name })}
                    </div>
                    <div slot="description">
                      {t("analysis.categorySummary", { count: cat.count })}
                    </div>
                    <p style={{ fontSize: "0.85rem", lineHeight: "1.5", margin: "0.5rem 0" }}>
                      {t(cat.descriptionKey)}
                    </p>
                    {cat.narrativeKey && (
                      <p
                        style={{
                          fontSize: "0.85rem",
                          lineHeight: "1.5",
                          margin: "0.5rem 0",
                          paddingInlineStart: "0.6rem",
                          borderInlineStart: "3px solid var(--calcite-color-border-1)",
                          color: "var(--calcite-color-text-2)"
                        }}
                      >
                        {t(cat.narrativeKey)}
                      </p>
                    )}
                    <PhoneNote descriptionKey={cat.descriptionKey} />
                    {getCategoryImages(cat.descriptionKey, categoryImages).map((image) => (
                        <figure key={image.url} style={{ margin: "0.75rem 0" }}>
                          <img
                            src={image.url}
                            alt={localizeText(image.alt || image.caption, i18n.resolvedLanguage)}
                            loading="lazy"
                            referrerPolicy="no-referrer"
                            style={{ display: "block", width: "100%", maxHeight: "220px", objectFit: "contain" }}
                          />
                          <figcaption style={{ fontSize: "0.8rem", color: "var(--calcite-color-text-2)", marginTop: "0.25rem" }}>
                            {image.caption && (
                              <span style={{ display: "block" }}>{localizeText(image.caption, i18n.resolvedLanguage)}</span>
                            )}
                            <LicenceNotice item={image} />
                          </figcaption>
                        </figure>
                    ))}
                    {config.showVideos !== false &&
                      getCategoryVideos(cat.descriptionKey, categoryVideos).map((video, vIdx) => (
                        <CategoryVideo key={`${video.videoId}-${video.start ?? 0}-${vIdx}`} video={video} />
                      ))}
                    <ObstacleList
                      obstacles={cat.obstacles}
                      onObstacleHover={onObstacleHover}
                      getPerspective={getObstaclePerspective}
                    />
                  </calcite-card>
                ))}
              </div>
            </calcite-tab>

            {/* Tab 2: Comparison with routes from film and literature */}
            {showWorkRoutes && (
              <calcite-tab tab="works">
                <div style={{ paddingTop: "0.75rem" }}>
                  <WorkRoutes
                    analysis={analysis}
                    selectedId={workRouteId}
                    onSelect={setWorkRouteId}
                    showVideos={config.showVideos !== false}
                  />
                </div>
              </calcite-tab>
            )}

            {/* Tab 3: Reflection at the end: questions about the student's own route first */}
            <calcite-tab tab="reflection">
              <div style={{ display: "flex", flexDirection: "column", gap: "0.5rem", paddingTop: "0.75rem" }}>
                <p style={{ margin: "0 0 0.25rem", fontSize: "0.85rem", lineHeight: "1.5" }}>{t("narratives.general")}</p>
                {reflectionQuestions.map((q, idx) => (
                  <calcite-card key={idx} style={{ width: "100%" }}>
                    <div slot="heading" style={{ fontSize: "0.85rem", fontWeight: "normal", lineHeight: "1.4" }}>
                      <strong>{t("analysis.questionNumber", { number: idx + 1 })}</strong> {q}
                    </div>
                  </calcite-card>
                ))}
              </div>
            </calcite-tab>
            </calcite-tabs>
          </div>
        )}
      </div>
    </calcite-panel>
  );
}
