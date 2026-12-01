import React, { useState, useRef, useCallback, useEffect } from "react";
import Header from "./components/Header.jsx";
import MapContainer from "./components/MapContainer.jsx";
import AnalysisPanel from "./components/AnalysisPanel.jsx";
import GuideModal from "./components/GuideModal.jsx";
import LegalModal from "./components/LegalModal.jsx";
import WebGLNotice from "./components/WebGLNotice.jsx";
import WorkListBuilder from "./components/WorkListBuilder.jsx";
import { loadWorkLists, readWorkListTokens } from "./work-lists.js";
import { BUILT_IN_WORK_IDS } from "./work-views.js";
import { supportsWebGL2 } from "./webgl.js";
import { useTranslation } from "react-i18next";
import { getConfig } from "./config.js";
import { getReturnLink } from "./return-link.js";
import {
  INITIAL_REFERENCE_LAYERS,
  HELP_STAGES,
  getAllowedReferenceLayers,
  isStageUnlocked,
  recordHelpUse
} from "./reference-layers.js";

export default function App() {
  const { t } = useTranslation();
  const [config] = useState(() => getConfig());
  // Optional link back to the calling app (?back=<url>&backLabel=<text>)
  const [returnLink] = useState(() => getReturnLink());
  // The map needs WebGL2; without it, show fixes instead of an empty map.
  const [webgl2Available] = useState(() => supportsWebGL2());
  const [routeCount, setRouteCount] = useState(0);
  const [startingPointId, setStartingPointId] = useState(null);
  const [analyzing, setAnalyzing] = useState(false);
  const [analysisResult, setAnalysisResult] = useState(null);
  const [errorMessage, setErrorMessage] = useState(null);
  const [statusMessage, setStatusMessage] = useState(null);

  const [panelOpen, setPanelOpen] = useState(true);
  const [guideOpen, setGuideOpen] = useState(false);
  const [legalOpen, setLegalOpen] = useState(false);
  const [referenceLayers, setReferenceLayers] = useState(INITIAL_REFERENCE_LAYERS);
  const [referenceLayerAvailability, setReferenceLayerAvailability] = useState(null);
  const [usedHelp, setUsedHelp] = useState({});
  const helpLevel = config.helpLevel ?? 2;
  const builderMode = config.workListBuilder === true;

  // Teachers' film and literature lists from the link (#werkliste=…, backlog T6).
  const [workLists, setWorkLists] = useState([]);
  useEffect(() => {
    let current = true;
    const load = async () => {
      const lists = await loadWorkLists(readWorkListTokens(window.location.hash), BUILT_IN_WORK_IDS);
      if (current) setWorkLists(lists);
    };
    load();
    window.addEventListener("hashchange", load);
    return () => {
      current = false;
      window.removeEventListener("hashchange", load);
    };
  }, []);

  // Switch off help layers that the configured help level no longer allows.
  useEffect(() => {
    const allowed = getAllowedReferenceLayers(helpLevel);
    setReferenceLayers((previous) => {
      const next = { ...previous };
      for (const key of Object.keys(HELP_STAGES)) {
        if (!allowed.includes(key)) next[key] = false;
      }
      return next;
    });
  }, [helpLevel]);

  const handleReferenceLayerChange = (key, value) => {
    if (Object.hasOwn(HELP_STAGES, key)) {
      if (value && (!getAllowedReferenceLayers(helpLevel).includes(key) || !isStageUnlocked(key, usedHelp))) return;
      setUsedHelp((previous) => recordHelpUse(previous, key, value));
    }
    setReferenceLayers((previous) => ({ ...previous, [key]: value }));
  };

  const mapContainerRef = useRef(null);

  const handleRouteChange = useCallback((count) => {
    setRouteCount(count);
    if (count === 0) {
      setAnalysisResult(null);
    }
  }, []);

  const handleAnalyze = async () => {
    if (!mapContainerRef.current) return;
    mapContainerRef.current.highlightObstacle(null);
    setAnalyzing(true);
    setErrorMessage(null);
    try {
      const summary = await mapContainerRef.current.analyze();
      setAnalysisResult(summary ? { ...summary, helpUsed: usedHelp } : summary);
      setPanelOpen(true);
    } catch (err) {
      console.error("Analysis error:", err);
      // Errors from the analysis carry a code with a translated message; others show their own text.
      setErrorMessage(
        err.code ? t(`errors.${err.code}`, { detail: err.detail || "" }) : err.message || t("errors.analysisFailed")
      );
    } finally {
      setAnalyzing(false);
    }
  };

  const handleClear = () => {
    if (mapContainerRef.current) {
      mapContainerRef.current.clearAll();
    }
    setRouteCount(0);
    setAnalysisResult(null);
    setErrorMessage(null);
  };

  const handleShowWorkRoute = useCallback((route, labels) => {
    mapContainerRef.current?.showWorkRoute(route, labels);
  }, []);

  const handleObstacleHover = (obstacle) => {
    mapContainerRef.current?.highlightObstacle(obstacle);
  };

  const closePanel = () => {
    handleObstacleHover(null);
    setPanelOpen(false);
  };

  return (
    <calcite-shell style={{ width: "100vw", height: "100vh", display: "flex", flexDirection: "column" }}>
      <Header
        builderMode={builderMode}
        returnLink={returnLink}
        routeCount={routeCount}
        analyzing={analyzing}
        onAnalyze={handleAnalyze}
        onClear={handleClear}
        onOpenGuide={() => setGuideOpen(true)}
        onOpenLegal={() => setLegalOpen(true)}
        panelOpen={panelOpen}
        onTogglePanel={() => {
          handleObstacleHover(null);
          setPanelOpen((prev) => !prev);
        }}
      />

      <calcite-shell-panel
        slot="panel-end"
        position="end"
        resizable
        width-scale="l"
        collapsed={!panelOpen ? true : undefined}
      >
        {builderMode ? (
          <WorkListBuilder
            initialLists={workLists}
            mapRef={mapContainerRef}
            onClose={closePanel}
          />
        ) : (
        <AnalysisPanel
          workLists={workLists}
          analysis={analysisResult}
          analyzing={analyzing}
          config={config}
          onClose={closePanel}
          onOpenGuide={() => setGuideOpen(true)}
          onObstacleHover={handleObstacleHover}
          referenceLayers={referenceLayers}
          referenceLayerAvailability={referenceLayerAvailability}
          helpLevel={helpLevel}
          usedHelp={usedHelp}
          onStartingPointChange={(id) => {
            setStartingPointId(id);
            mapContainerRef.current?.goToStartingPoint(id);
          }}
          routeCount={routeCount}
          startingPointId={startingPointId}
          onReferenceLayerChange={handleReferenceLayerChange}
          onShowWorkRoute={handleShowWorkRoute}
        />
        )}
      </calcite-shell-panel>

      <div style={{ position: "relative", width: "100%", height: "100%" }}>
        {!webgl2Available && <WebGLNotice />}
        {errorMessage && (
          <div
            style={{
              position: "absolute",
              top: "16px",
              left: "50%",
              transform: "translateX(-50%)",
              zIndex: 99,
              maxWidth: "600px",
              width: "90%"
            }}
          >
            <calcite-notice open kind="danger" icon="exclamation-mark-triangle">
              <div slot="title">{t("errors.title")}</div>
              <div slot="message">{errorMessage}</div>
              <calcite-action
                slot="actions-end"
                icon="x"
                text={t("errors.dismiss")}
                onClick={() => setErrorMessage(null)}
              />
            </calcite-notice>
          </div>
        )}

        {/* Without WebGL2 the map cannot render: skip it (avoids the SDK's own error and needless requests). */}
        {webgl2Available && (
          <MapContainer
            ref={mapContainerRef}
            config={config}
            drawingEnabled={!builderMode}
            onRouteChange={handleRouteChange}
            onStatusUpdate={(msg) => setStatusMessage(msg)}
            referenceLayers={referenceLayers}
            onReferenceLayerAvailabilityChange={setReferenceLayerAvailability}
          />
        )}
      </div>

      <LegalModal open={legalOpen} onClose={() => setLegalOpen(false)} imprint={config.imprint} />

      <GuideModal
        onOpenLegal={() => {
          setGuideOpen(false);
          setLegalOpen(true);
        }}
        open={guideOpen}
        onClose={() => setGuideOpen(false)}
      />
    </calcite-shell>
  );
}
