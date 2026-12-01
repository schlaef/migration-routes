import React, { useEffect, useMemo, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import useCalciteEvent from "./useCalciteEvent.js";
import WorkRoutes from "./WorkRoutes.jsx";
import LanguageSelect from "./LanguageSelect.jsx";
import { WORK_ROUTES, getWorkRouteVideos } from "../work-routes.js";
import { BUILT_IN_WORK_IDS, WORK_KIND_ICONS, buildWorkGroups, findWorkView } from "../work-views.js";
import {
  WORK_LIST_CATEGORIES,
  WORK_LIST_KINDS,
  WORK_LIST_LIMITS,
  buildWorkListLink,
  cleanHttpsUrl,
  cleanWorkList,
  encodeWorkList,
  extractWorkListTokens,
  getCheckCode,
  loadWorkLists,
  parseYouTubeId
} from "../work-lists.js";
import { findProfanity } from "../profanity.js";
import { getBlockedLinkReason } from "../link-filter.js";

const DRAFT_KEY = "migration_routes_work_list_draft";
const hint = { display: "block", marginTop: "0.2rem", fontSize: "0.75rem", lineHeight: "1.4", color: "var(--calcite-color-text-3)" };
const warning = { ...hint, color: "var(--calcite-color-status-danger)" };
const small = { margin: 0, fontSize: "0.8rem", lineHeight: "1.45", color: "var(--calcite-color-text-2)" };

let nextLocalId = 1;
const localId = () => `w${Date.now().toString(36)}${(nextLocalId++).toString(36)}`;

// ---------------------------------------------------------------------------------------------
// Editable works <-> list data
// ---------------------------------------------------------------------------------------------

const emptyWork = () => ({
  id: localId(),
  kind: "film",
  title: "",
  author: "",
  year: "",
  language: "",
  age: "",
  description: "",
  link: "",
  trailer: "",
  stations: []
});

function toEditable(work) {
  if (work.ref) return { id: localId(), ref: work.ref };
  return {
    ...emptyWork(),
    ...work,
    year: work.year ? String(work.year) : "",
    trailer: work.trailer ? `https://www.youtube.com/watch?v=${work.trailer}` : "",
    stations: (work.stations || []).map((station) => ({ ...station, id: localId() }))
  };
}

function toData(work) {
  if (work.ref) return { ref: work.ref };
  const { id, stations, ...rest } = work;
  return { ...rest, stations: stations.map(({ id: stationId, ...station }) => station) };
}

function readDraft() {
  try {
    const works = JSON.parse(window.localStorage.getItem(DRAFT_KEY) || "[]");
    return Array.isArray(works) ? cleanWorkList(works, BUILT_IN_WORK_IDS).works.map(toEditable) : [];
  } catch {
    return [];
  }
}

function writeDraft(works) {
  try {
    if (works.length) window.localStorage.setItem(DRAFT_KEY, JSON.stringify(works.map(toData)));
    else window.localStorage.removeItem(DRAFT_KEY);
  } catch {
    // Storage may be unavailable (private mode); the draft is only a convenience.
  }
}

// ---------------------------------------------------------------------------------------------
// Filters (swear words, blocked platforms): shown as errors, a link can only be created without them
// ---------------------------------------------------------------------------------------------

const textsOf = (work) =>
  work.ref ? [] : [work.title, work.author, work.language, work.age, work.description, ...work.stations.flatMap((s) => [s.name, s.text])];

function blockedLink(link) {
  const url = cleanHttpsUrl(link);
  return url ? getBlockedLinkReason(url) : "";
}

export function countFilterProblems(works) {
  return works.reduce(
    (sum, work) => sum + textsOf(work).reduce((n, text) => n + findProfanity(text).length, 0) + (work.ref ? 0 : blockedLink(work.link) ? 1 : 0),
    0
  );
}

// ---------------------------------------------------------------------------------------------
// Form fields (Calcite inputs; their events need addEventListener)
// ---------------------------------------------------------------------------------------------

function TextField({ label, value, onChange, maxLength, placeholder, multiline = false, note, error, checkWords = false }) {
  const { t } = useTranslation();
  const ref = useRef(null);
  const badWords = checkWords ? findProfanity(value) : [];
  if (!error && badWords.length) error = t("workLists.builder.profanity", { words: badWords.join(", ") });
  useCalciteEvent(ref, multiline ? "calciteTextAreaInput" : "calciteInputTextInput", (event) =>
    onChange(event.target.value)
  );
  return (
    <calcite-label scale="s" style={{ marginBottom: "0.6rem" }}>
      {label}
      {multiline ? (
        <calcite-text-area ref={ref} value={value} max-length={maxLength} rows={3} scale="s" placeholder={placeholder} resize="vertical" />
      ) : (
        <calcite-input-text ref={ref} value={value} max-length={maxLength} scale="s" placeholder={placeholder} />
      )}
      {error ? <span style={warning}>{error}</span> : note && <span style={hint}>{note}</span>}
    </calcite-label>
  );
}

function SelectField({ label, value, options, onChange }) {
  const ref = useRef(null);
  useCalciteEvent(ref, "calciteSelectChange", (event) => onChange(event.target.value));
  return (
    <calcite-label scale="s" style={{ marginBottom: "0.6rem" }}>
      {label}
      <calcite-select ref={ref} scale="s" label={label} value={value}>
        {options.map((option) => (
          <calcite-option key={option.value} value={option.value} selected={option.value === value ? true : undefined}>
            {option.label}
          </calcite-option>
        ))}
      </calcite-select>
    </calcite-label>
  );
}

// ---------------------------------------------------------------------------------------------
// Builder
// ---------------------------------------------------------------------------------------------

/**
 * Builder for teachers' film and literature lists (?werkliste-erstellen, backlog T6).
 * The list is only stored in the link it creates (and as a local draft in this browser).
 */
export default function WorkListBuilder({ initialLists = [], mapRef, onClose }) {
  const { t, i18n } = useTranslation();
  const [works, setWorks] = useState(readDraft);
  const [selectedId, setSelectedId] = useState(null);
  const [builtInChoice, setBuiltInChoice] = useState(WORK_ROUTES[0]?.id || "");
  const [loadInput, setLoadInput] = useState("");
  const [loadMessage, setLoadMessage] = useState(null);
  const [result, setResult] = useState(null);
  const [copied, setCopied] = useState(false);
  const [pickingStation, setPickingStation] = useState(null);
  const [previewKey, setPreviewKey] = useState(null);
  const appliedInitial = useRef(false);

  // A link opened with ?werkliste-erstellen#werkliste=… loads that list for editing.
  useEffect(() => {
    if (appliedInitial.current) return;
    const loaded = initialLists.filter((list) => !list.error).flatMap((list) => list.works);
    if (loaded.length) {
      appliedInitial.current = true;
      setWorks(loaded.map(toEditable));
      setLoadMessage({ kind: "success", text: t("workLists.builder.loadedFromLink", { count: loaded.length }) });
    } else if (initialLists.some((list) => list.error)) {
      appliedInitial.current = true;
      setLoadMessage({ kind: "danger", text: t(`workLists.errors.${initialLists.find((list) => list.error).error}`) });
    }
  }, [initialLists, t]);

  useEffect(() => {
    writeDraft(works);
    setResult(null);
    setCopied(false);
  }, [works]);

  const selected = works.find((work) => work.id === selectedId) || null;
  const cleaned = useMemo(() => cleanWorkList(works.map(toData), BUILT_IN_WORK_IDS), [works]);
  const previewGroups = useMemo(
    () => buildWorkGroups({ lists: [{ works: cleaned.works, skipped: 0, checkCode: result?.checkCode }], mode: "ersetzen", t }),
    // i18n.resolvedLanguage: app works are shown in the current language.
    [cleaned, result, t, i18n.resolvedLanguage]
  );

  // Zoom to a work once when it is opened for editing, not on every edit.
  const zoomNext = useRef(false);
  useEffect(() => {
    zoomNext.current = true;
  }, [selectedId, previewKey]);

  // Map: the work being edited, or the work selected in the preview.
  useEffect(() => {
    const map = mapRef?.current;
    if (!map) return;
    if (previewKey) {
      const view = findWorkView(previewGroups, previewKey);
      map.showWorkRoute(view?.stations.length ? view : null, view ? view.stations.map((station) => station.name) : [], {
        zoom: zoomNext.current
      });
      zoomNext.current = false;
      return;
    }
    const route = selected && !selected.ref ? selected : selected?.ref ? WORK_ROUTES.find((r) => r.id === selected.ref) : null;
    if (!route?.stations.length) {
      map.showWorkRoute(null);
      return;
    }
    const labels = selected.ref
      ? route.stations.map((station) => t(`workRoutes.${route.id}.stations.${station.id}.name`))
      : route.stations.map((station, index) => station.name || String(index + 1));
    map.showWorkRoute(route, labels, { zoom: zoomNext.current });
    zoomNext.current = false;
  }, [selected, previewKey, previewGroups, mapRef, t]);

  useEffect(() => () => mapRef?.current?.cancelPick?.(), [mapRef]);

  // ---- list operations ------------------------------------------------------------------------

  const updateWork = (id, changes) => setWorks((list) => list.map((work) => (work.id === id ? { ...work, ...changes } : work)));
  const updateStation = (workId, stationId, changes) =>
    setWorks((list) =>
      list.map((work) =>
        work.id === workId
          ? { ...work, stations: work.stations.map((station) => (station.id === stationId ? { ...station, ...changes } : station)) }
          : work
      )
    );
  const move = (items, index, delta) => {
    const next = [...items];
    const target = index + delta;
    if (target < 0 || target >= next.length) return items;
    [next[index], next[target]] = [next[target], next[index]];
    return next;
  };
  const canAddWork = works.length < WORK_LIST_LIMITS.works;

  const addWork = () => {
    if (!canAddWork) return;
    const work = emptyWork();
    setWorks((list) => [...list, work]);
    setSelectedId(work.id);
    setPreviewKey(null);
  };

  const addBuiltIn = () => {
    if (!canAddWork || !builtInChoice) return;
    const work = { id: localId(), ref: builtInChoice };
    setWorks((list) => [...list, work]);
    setSelectedId(work.id);
    setPreviewKey(null);
  };

  // "Anpassen": copy an app work into the list in the current language; from then on it is the teacher's entry.
  const adaptBuiltIn = (work) => {
    const route = WORK_ROUTES.find((entry) => entry.id === work.ref);
    if (!route) return;
    const trailer = getWorkRouteVideos(route).find((video) => video.key === "trailer");
    updateWork(work.id, {
      ...emptyWork(),
      id: work.id,
      ref: undefined,
      kind: route.kind,
      title: t(`workRoutes.${route.id}.title`),
      author: t(`workRoutes.${route.id}.meta`),
      description: t(`workRoutes.${route.id}.summary`),
      trailer: trailer ? `https://www.youtube.com/watch?v=${trailer.videoId}` : "",
      stations: route.stations.map((station) => ({
        id: localId(),
        coordinates: station.coordinates,
        category: station.category,
        name: t(`workRoutes.${route.id}.stations.${station.id}.name`),
        text: t(`workRoutes.${route.id}.stations.${station.id}.text`)
      }))
    });
  };

  const removeWork = (id) => {
    setWorks((list) => list.filter((work) => work.id !== id));
    if (selectedId === id) setSelectedId(null);
  };

  const pickStation = async (work, stationId = null) => {
    if (!mapRef?.current) return;
    setPickingStation(stationId || "new");
    const coordinates = await mapRef.current.pickPoint();
    setPickingStation(null);
    if (!coordinates) return;
    const rounded = coordinates.map((value) => Math.round(value * 100) / 100);
    if (stationId) {
      updateStation(work.id, stationId, { coordinates: rounded });
    } else {
      setWorks((list) =>
        list.map((entry) =>
          entry.id === work.id && entry.stations.length < WORK_LIST_LIMITS.stations
            ? { ...entry, stations: [...entry.stations, { id: localId(), coordinates: rounded, category: "general", name: "", text: "" }] }
            : entry
        )
      );
    }
  };

  // ---- load, create link, start over -----------------------------------------------------------

  const loadLink = async () => {
    const tokens = extractWorkListTokens(loadInput);
    if (!tokens.length) {
      setLoadMessage({ kind: "danger", text: t("workLists.errors.noList") });
      return;
    }
    const lists = await loadWorkLists(tokens, BUILT_IN_WORK_IDS);
    const loaded = lists.filter((list) => !list.error).flatMap((list) => list.works);
    if (!loaded.length) {
      const error = lists.find((list) => list.error)?.error || "empty";
      setLoadMessage({ kind: "danger", text: t(`workLists.errors.${error}`) });
      return;
    }
    if (works.length && !window.confirm(t("workLists.builder.confirmReplace"))) return;
    setWorks(loaded.slice(0, WORK_LIST_LIMITS.works).map(toEditable));
    setSelectedId(null);
    setPreviewKey(null);
    setLoadInput("");
    setLoadMessage({ kind: "success", text: t("workLists.builder.loadedFromLink", { count: loaded.length }) });
  };

  const createLink = async () => {
    try {
      const data = works.map(toData);
      const token = await encodeWorkList(data, BUILT_IN_WORK_IDS);
      const link = buildWorkListLink(window.location.href, [token]);
      setResult({ link, checkCode: await getCheckCode(data, BUILT_IN_WORK_IDS) });
      setCopied(false);
    } catch (error) {
      setResult({ error: error.code || "corrupt" });
    }
  };

  const copyLink = async () => {
    if (!result?.link) return;
    try {
      await navigator.clipboard.writeText(result.link);
      setCopied(true);
    } catch {
      setCopied(false);
    }
  };

  const startOver = () => {
    if (works.length && !window.confirm(t("workLists.builder.confirmStartOver"))) return;
    setWorks([]);
    setSelectedId(null);
    setPreviewKey(null);
    setLoadMessage(null);
  };

  // ---- rendering --------------------------------------------------------------------------------

  const kindOptions = WORK_LIST_KINDS.map((kind) => ({ value: kind, label: t(`workLists.kinds.${kind}`) }));
  const categoryOptions = WORK_LIST_CATEGORIES.map((category) => ({
    value: category,
    label: category === "general" ? t("workLists.builder.categoryNone") : t(`workRoutes.categories.${category}`)
  }));
  const builtInOptions = WORK_ROUTES.map((route) => ({ value: route.id, label: t(`workRoutes.${route.id}.title`) }));
  const tooLong = result?.link && result.link.length > WORK_LIST_LIMITS.recommendedLinkLength;
  const invalidTitles = works.filter((work) => !work.ref && !work.title.trim()).length;
  const filterProblems = countFilterProblems(works);

  const workTitle = (work) =>
    work.ref ? t(`workRoutes.${work.ref}.title`) : work.title.trim() || t("workLists.builder.untitled");

  return (
    <calcite-panel
      heading={t("workLists.builder.title")}
      description={t("workLists.builder.subtitle")}
      style={{ height: "100%" }}
    >
      <div slot="header-actions-end">
        <LanguageSelect />
        {onClose && <calcite-action text={t("analysis.closePanel")} icon="x" onClick={onClose} title={t("analysis.collapsePanel")} />}
      </div>
      <div style={{ padding: "0.75rem", display: "flex", flexDirection: "column", gap: "0.75rem" }}>
        <calcite-notice open kind="brand" icon="lightbulb" scale="s" width="full">
          <div slot="title">{t("workLists.builder.introTitle")}</div>
          <div slot="message">
            <ol style={{ margin: "0.25rem 0 0", paddingLeft: "1.2rem" }}>
              {t("workLists.builder.introSteps", { returnObjects: true }).map((step, index) => (
                <li key={index}>{step}</li>
              ))}
            </ol>
          </div>
        </calcite-notice>

        <calcite-notice open kind="warning" icon="exclamation-mark-triangle" scale="s" width="full">
          <div slot="title">{t("workLists.builder.rulesTitle")}</div>
          <div slot="message">
            <ul style={{ margin: "0.25rem 0 0", paddingLeft: "1.2rem" }}>
              {t("workLists.builder.rules", { returnObjects: true }).map((rule, index) => (
                <li key={index}>{rule}</li>
              ))}
            </ul>
          </div>
        </calcite-notice>

        {/* Existing link: view, change and extend a list created earlier */}
        <calcite-block data-section="load" heading={t("workLists.builder.loadHeading")} description={t("workLists.builder.loadDescription")} collapsible expanded={works.length === 0 ? true : undefined}>
          <calcite-icon slot="icon" icon="upload" scale="s" />
          <TextField
            label={t("workLists.builder.loadLabel")}
            value={loadInput}
            onChange={setLoadInput}
            placeholder="https://…#werkliste=v1.…"
          />
          <calcite-button scale="s" icon-start="upload" disabled={loadInput.trim() ? undefined : true} onClick={loadLink}>
            {t("workLists.builder.loadButton")}
          </calcite-button>
        </calcite-block>

        {loadMessage && (
          <calcite-notice open kind={loadMessage.kind} scale="s" width="full">
            <div slot="message">{loadMessage.text}</div>
          </calcite-notice>
        )}

        {/* Works of the list */}
        <calcite-block data-section="works" heading={t("workLists.builder.worksHeading", { count: works.length, max: WORK_LIST_LIMITS.works })} expanded>
          <calcite-icon slot="icon" icon="book" scale="s" />
          {works.length === 0 && <p style={small}>{t("workLists.builder.noWorks")}</p>}
          {works.length > 0 && (
            <calcite-list label={t("workLists.builder.worksHeading", { count: works.length, max: WORK_LIST_LIMITS.works })} selection-mode="none" scale="s">
              {works.map((work, index) => (
                <calcite-list-item
                  key={work.id}
                  label={workTitle(work)}
                  description={work.ref ? t("workLists.builder.fromApp") : t(`workLists.kinds.${work.kind}`)}
                  style={work.id === selectedId ? { "--calcite-list-background-color": "var(--calcite-color-foreground-current)" } : undefined}
                >
                  <calcite-icon slot="content-start" icon={WORK_KIND_ICONS[work.ref ? WORK_ROUTES.find((r) => r.id === work.ref)?.kind : work.kind] || "file"} scale="s" />
                  <calcite-action slot="actions-end" icon="pencil" scale="s" text={t("workLists.builder.edit")} title={t("workLists.builder.edit")} active={work.id === selectedId ? true : undefined} onClick={() => { setSelectedId(work.id === selectedId ? null : work.id); setPreviewKey(null); }} />
                  <calcite-action slot="actions-end" icon="arrow-up" scale="s" text={t("workLists.builder.moveUp")} title={t("workLists.builder.moveUp")} disabled={index === 0 ? true : undefined} onClick={() => setWorks((list) => move(list, index, -1))} />
                  <calcite-action slot="actions-end" icon="arrow-down" scale="s" text={t("workLists.builder.moveDown")} title={t("workLists.builder.moveDown")} disabled={index === works.length - 1 ? true : undefined} onClick={() => setWorks((list) => move(list, index, 1))} />
                  <calcite-action slot="actions-end" icon="trash" scale="s" text={t("workLists.builder.remove")} title={t("workLists.builder.remove")} onClick={() => removeWork(work.id)} />
                </calcite-list-item>
              ))}
            </calcite-list>
          )}
          <div style={{ display: "flex", flexWrap: "wrap", gap: "0.5rem", alignItems: "flex-end", marginTop: "0.75rem" }}>
            <calcite-button scale="s" icon-start="plus" disabled={canAddWork ? undefined : true} onClick={addWork}>
              {t("workLists.builder.addWork")}
            </calcite-button>
          </div>
          <div style={{ display: "flex", flexWrap: "wrap", gap: "0.5rem", alignItems: "flex-end", marginTop: "0.5rem" }}>
            <div style={{ flex: "1 1 12rem" }}>
              <SelectField label={t("workLists.builder.addBuiltInLabel")} value={builtInChoice} options={builtInOptions} onChange={setBuiltInChoice} />
            </div>
            <calcite-button scale="s" appearance="outline" icon-start="plus" disabled={canAddWork ? undefined : true} onClick={addBuiltIn} style={{ marginBottom: "0.6rem" }}>
              {t("workLists.builder.addBuiltIn")}
            </calcite-button>
          </div>
          {!canAddWork && <span style={warning}>{t("workLists.builder.maxWorks", { max: WORK_LIST_LIMITS.works })}</span>}
        </calcite-block>

        {/* Editor for the selected work */}
        {selected && (
          <calcite-block data-section="editor" heading={t("workLists.builder.editHeading", { title: workTitle(selected) })} expanded>
            <calcite-icon slot="icon" icon="pencil" scale="s" />
            {selected.ref ? (
              <div style={{ display: "flex", flexDirection: "column", gap: "0.5rem" }}>
                <p style={small}>{t("workLists.builder.builtInNote")}</p>
                <calcite-button scale="s" appearance="outline" icon-start="pencil" onClick={() => adaptBuiltIn(selected)}>
                  {t("workLists.builder.adapt")}
                </calcite-button>
              </div>
            ) : (
              <WorkForm
                work={selected}
                kindOptions={kindOptions}
                categoryOptions={categoryOptions}
                pickingStation={pickingStation}
                onChange={(changes) => updateWork(selected.id, changes)}
                onStationChange={(stationId, changes) => updateStation(selected.id, stationId, changes)}
                onStationMove={(index, delta) => updateWork(selected.id, { stations: move(selected.stations, index, delta) })}
                onStationRemove={(stationId) => updateWork(selected.id, { stations: selected.stations.filter((s) => s.id !== stationId) })}
                onPick={(stationId) => pickStation(selected, stationId)}
                onCancelPick={() => mapRef?.current?.cancelPick?.()}
              />
            )}
          </calcite-block>
        )}

        {/* Create the link */}
        <calcite-block data-section="link" heading={t("workLists.builder.linkHeading")} description={t("workLists.builder.linkDescription")} expanded>
          <calcite-icon slot="icon" icon="link" scale="s" />
          {invalidTitles > 0 && <span style={warning}>{t("workLists.builder.missingTitles", { count: invalidTitles })}</span>}
          {filterProblems > 0 && <span style={warning}>{t("workLists.builder.filterProblems", { count: filterProblems })}</span>}
          <div style={{ display: "flex", flexWrap: "wrap", gap: "0.5rem", marginTop: "0.25rem" }}>
            <calcite-button scale="s" icon-start="link" disabled={cleaned.works.length && !filterProblems ? undefined : true} onClick={createLink}>
              {t("workLists.builder.createLink")}
            </calcite-button>
            <calcite-button scale="s" appearance="outline" kind="neutral" icon-start="reset" disabled={works.length ? undefined : true} onClick={startOver}>
              {t("workLists.builder.startOver")}
            </calcite-button>
          </div>
          {result?.error && (
            <calcite-notice open kind="danger" scale="s" width="full" style={{ marginTop: "0.5rem" }}>
              <div slot="message">{t(`workLists.errors.${result.error}`)}</div>
            </calcite-notice>
          )}
          {result?.link && (
            <div style={{ display: "flex", flexDirection: "column", gap: "0.5rem", marginTop: "0.75rem" }}>
              <calcite-notice open kind="success" icon="check-circle" scale="s" width="full">
                <div slot="title">{t("workLists.builder.linkReady")}</div>
                <div slot="message">
                  {t("workLists.builder.checkCodeIntro")}{" "}
                  <strong style={{ fontFamily: "monospace", fontSize: "1.05rem", letterSpacing: "0.08em" }}>{result.checkCode}</strong>
                </div>
              </calcite-notice>
              <textarea
                readOnly
                value={result.link}
                rows={4}
                aria-label={t("workLists.builder.linkLabel")}
                onFocus={(event) => event.target.select()}
                style={{ width: "100%", fontFamily: "monospace", fontSize: "0.75rem", wordBreak: "break-all", resize: "vertical" }}
              />
              <span style={tooLong ? warning : hint}>
                {t(tooLong ? "workLists.builder.lengthWarning" : "workLists.builder.lengthOk", {
                  length: result.link.length,
                  max: WORK_LIST_LIMITS.recommendedLinkLength
                })}
              </span>
              <div style={{ display: "flex", flexWrap: "wrap", gap: "0.5rem" }}>
                <calcite-button scale="s" icon-start={copied ? "check" : "copy-to-clipboard"} onClick={copyLink}>
                  {copied ? t("workLists.builder.copied") : t("workLists.builder.copy")}
                </calcite-button>
                <calcite-button scale="s" appearance="outline" icon-start="launch" href={result.link} target="_blank" rel="noopener">
                  {t("workLists.builder.testLink")}
                </calcite-button>
              </div>
              <p style={small}>{t("workLists.builder.keepLink")}</p>
            </div>
          )}
        </calcite-block>

        {/* Preview: as students will see the tab */}
        <calcite-block data-section="preview" heading={t("workLists.builder.previewHeading")} description={t("workLists.builder.previewDescription")} collapsible>
          <calcite-icon slot="icon" icon="view-visible" scale="s" />
          {cleaned.works.length ? (
            <WorkRoutes
              groups={previewGroups}
              selectedKey={previewKey}
              onSelect={(key) => {
                setPreviewKey(key);
                if (key) setSelectedId(null);
              }}
              showComparison={false}
            />
          ) : (
            <p style={small}>{t("workLists.builder.noWorks")}</p>
          )}
        </calcite-block>
      </div>
    </calcite-panel>
  );
}

/**
 * Form for one of the teacher's own works, with its stations.
 */
function WorkForm({ work, kindOptions, categoryOptions, pickingStation, onChange, onStationChange, onStationMove, onStationRemove, onPick, onCancelPick }) {
  const { t } = useTranslation();
  const linkError = !work.link.trim()
    ? ""
    : !cleanHttpsUrl(work.link)
      ? t("workLists.builder.linkInvalid")
      : blockedLink(work.link)
        ? t("workLists.builder.linkBlocked")
        : "";
  const trailerError = work.trailer.trim() && !parseYouTubeId(work.trailer) ? t("workLists.builder.trailerInvalid") : "";
  const yearError = work.year.trim() && !/^\d{4}$/.test(work.year.trim()) ? t("workLists.builder.yearInvalid") : "";
  const canAddStation = work.stations.length < WORK_LIST_LIMITS.stations;

  return (
    <div>
      <SelectField label={t("workLists.fields.kind")} value={work.kind} options={kindOptions} onChange={(kind) => onChange({ kind })} />
      <TextField
        checkWords label={t("workLists.fields.title")}
        value={work.title}
        onChange={(title) => onChange({ title })}
        maxLength={WORK_LIST_LIMITS.title}
        error={work.title.trim() ? "" : t("workLists.builder.titleRequired")}
      />
      <TextField checkWords label={t("workLists.fields.author")} value={work.author} onChange={(author) => onChange({ author })} maxLength={WORK_LIST_LIMITS.author} />
      <div style={{ display: "flex", gap: "0.5rem", flexWrap: "wrap" }}>
        <div style={{ flex: "1 1 5rem" }}>
          <TextField label={t("workLists.fields.year")} value={work.year} onChange={(year) => onChange({ year })} maxLength={4} error={yearError} />
        </div>
        <div style={{ flex: "2 1 8rem" }}>
          <TextField checkWords label={t("workLists.fields.language")} value={work.language} onChange={(language) => onChange({ language })} maxLength={WORK_LIST_LIMITS.language} />
        </div>
        <div style={{ flex: "1 1 5rem" }}>
          <TextField checkWords label={t("workLists.fields.age")} value={work.age} onChange={(age) => onChange({ age })} maxLength={WORK_LIST_LIMITS.age} placeholder="12+" />
        </div>
      </div>
      <TextField
        checkWords label={t("workLists.fields.description")}
        value={work.description}
        onChange={(description) => onChange({ description })}
        maxLength={WORK_LIST_LIMITS.description}
        multiline
        note={t("workLists.builder.descriptionNote")}
      />
      <TextField
        label={t("workLists.fields.link")}
        value={work.link}
        onChange={(link) => onChange({ link })}
        maxLength={WORK_LIST_LIMITS.link}
        placeholder="https://…"
        note={t("workLists.builder.linkNote")}
        error={linkError}
      />
      <TextField
        label={t("workLists.fields.trailer")}
        value={work.trailer}
        onChange={(trailer) => onChange({ trailer })}
        placeholder="https://www.youtube.com/watch?v=…"
        note={t("workLists.builder.trailerNote")}
        error={trailerError}
      />

      <h4 style={{ margin: "0.75rem 0 0.25rem", fontSize: "0.9rem" }}>
        {t("workLists.builder.stationsHeading", { count: work.stations.length, max: WORK_LIST_LIMITS.stations })}
      </h4>
      <p style={{ ...small, marginBottom: "0.5rem" }}>{t("workLists.builder.stationsNote")}</p>
      {work.stations.map((station, index) => (
        <div
          key={station.id}
          style={{ border: "1px solid var(--calcite-color-border-3)", borderRadius: "4px", padding: "0.5rem", marginBottom: "0.5rem" }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: "0.25rem", marginBottom: "0.4rem" }}>
            <strong style={{ flex: 1, fontSize: "0.85rem" }}>
              {t("workLists.builder.stationNumber", { number: index + 1 })}
              <span style={{ fontWeight: "normal", color: "var(--calcite-color-text-3)" }}>
                {" "}({station.coordinates[1].toFixed(2)}, {station.coordinates[0].toFixed(2)})
              </span>
            </strong>
            <calcite-action icon="map-pin" scale="s" text={t("workLists.builder.moveStation")} title={t("workLists.builder.moveStation")} active={pickingStation === station.id ? true : undefined} onClick={() => (pickingStation === station.id ? onCancelPick() : onPick(station.id))} />
            <calcite-action icon="arrow-up" scale="s" text={t("workLists.builder.moveUp")} title={t("workLists.builder.moveUp")} disabled={index === 0 ? true : undefined} onClick={() => onStationMove(index, -1)} />
            <calcite-action icon="arrow-down" scale="s" text={t("workLists.builder.moveDown")} title={t("workLists.builder.moveDown")} disabled={index === work.stations.length - 1 ? true : undefined} onClick={() => onStationMove(index, 1)} />
            <calcite-action icon="trash" scale="s" text={t("workLists.builder.remove")} title={t("workLists.builder.remove")} onClick={() => onStationRemove(station.id)} />
          </div>
          <TextField checkWords label={t("workLists.fields.stationName")} value={station.name} onChange={(name) => onStationChange(station.id, { name })} maxLength={WORK_LIST_LIMITS.stationName} />
          <SelectField label={t("workLists.fields.category")} value={station.category} options={categoryOptions} onChange={(category) => onStationChange(station.id, { category })} />
          <TextField checkWords label={t("workLists.fields.stationText")} value={station.text} onChange={(text) => onStationChange(station.id, { text })} maxLength={WORK_LIST_LIMITS.stationText} multiline />
        </div>
      ))}
      <calcite-button
        scale="s"
        appearance={pickingStation === "new" ? "solid" : "outline"}
        icon-start="pin-plus"
        disabled={canAddStation ? undefined : true}
        onClick={() => (pickingStation === "new" ? onCancelPick() : onPick(null))}
      >
        {pickingStation === "new" ? t("workLists.builder.picking") : t("workLists.builder.addStation")}
      </calcite-button>
    </div>
  );
}
