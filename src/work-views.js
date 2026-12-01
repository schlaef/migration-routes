import { WORK_ROUTES, getWorkRouteVideos } from "./work-routes.js";
import { buildWatchUrl } from "./category-videos.js";
import { getLinkDomain } from "./work-lists.js";
import { maskProfanity } from "./profanity.js";

/**
 * One display model for the "Film & literature" tab, for the app's own works and for works from
 * teachers' lists (src/work-lists.js), so both are shown and drawn on the map the same way.
 *
 * View: { key, source: "app" | "list", builtInId?, kind, title, meta, summary, language, age,
 *         link, linkDomain, videos (embedded, app works only), trailerUrl (link only, list works),
 *         questions, stations: [{ key, name, text, category, coordinates, videos }] }
 */

export const WORK_KIND_ICONS = {
  film: "video",
  literature: "book",
  comic: "image",
  documentary: "camera",
  other: "file"
};

export const BUILT_IN_WORK_IDS = WORK_ROUTES.map((route) => route.id);

export function getBuiltInWorkView(route, t, keyPrefix = "app") {
  const videoTexts = (prefix, video) => ({
    ...video,
    title: t(`${prefix}.${video.key}.title`, { defaultValue: "" }),
    note: t(`${prefix}.${video.key}.note`, { defaultValue: "" })
  });
  const questions = t(`workRoutes.${route.id}.questions`, { returnObjects: true });
  return {
    key: `${keyPrefix}-${route.id}`,
    source: "app",
    builtInId: route.id,
    kind: route.kind,
    title: t(`workRoutes.${route.id}.title`),
    meta: t(`workRoutes.${route.id}.meta`),
    summary: t(`workRoutes.${route.id}.summary`),
    language: "",
    age: "",
    link: "",
    linkDomain: "",
    trailerUrl: "",
    videos: getWorkRouteVideos(route).map((video) => videoTexts(`workRoutes.${route.id}.videos`, video)),
    questions: Array.isArray(questions) ? questions : [],
    stations: route.stations.map((station) => ({
      key: station.id,
      name: t(`workRoutes.${route.id}.stations.${station.id}.name`),
      text: t(`workRoutes.${route.id}.stations.${station.id}.text`),
      category: station.category,
      coordinates: station.coordinates,
      videos: getWorkRouteVideos(route, station.id).map((video) =>
        videoTexts(`workRoutes.${route.id}.stations.${station.id}.videos`, video)
      )
    }))
  };
}

export function getListWorkView(work, key) {
  // Swear words are masked with "***" (src/profanity.js); `masked` counts them for a notice.
  let masked = 0;
  const clean = (text) => {
    const result = maskProfanity(text || "");
    masked += result.count;
    return result.text;
  };
  const view = {
    key,
    source: "list",
    kind: work.kind,
    title: clean(work.title),
    meta: clean([work.author, work.year].filter(Boolean).join(", ")),
    summary: clean(work.description),
    language: clean(work.language),
    age: clean(work.age),
    link: work.link || "",
    linkDomain: work.link ? getLinkDomain(work.link) : "",
    // Never embedded: a list could point to any video, so it is only offered as an external link.
    trailerUrl: work.trailer ? buildWatchUrl({ videoId: work.trailer }) : "",
    videos: [],
    questions: [],
    stations: (work.stations || []).map((station, index) => ({
      key: String(index),
      name: clean(station.name),
      text: clean(station.text),
      category: station.category,
      coordinates: station.coordinates,
      videos: []
    }))
  };
  view.masked = masked;
  return view;
}

/**
 * Groups for the tab: the app's works (unless replaced) and one group per teacher list.
 * lists: [{ works, skipped, checkCode, error }] as loaded from the link.
 * mode: "ergaenzen" (default: app works first) or "ersetzen" (only the lists, if one loaded).
 */
export function buildWorkGroups({ lists = [], mode = "ergaenzen", t }) {
  const loaded = lists.filter((list) => !list.error);
  const replace = mode === "ersetzen" && loaded.some((list) => list.works.length > 0);
  const groups = [];
  if (!replace) {
    groups.push({ type: "app", works: WORK_ROUTES.map((route) => getBuiltInWorkView(route, t)) });
  }
  lists.forEach((list, listIndex) => {
    const works = [];
    let refsInApp = 0;
    if (!list.error) {
      list.works.forEach((work, workIndex) => {
        const key = `list${listIndex}-${workIndex}`;
        if (work.ref) {
          // Already shown in the app's group; only needed when the lists replace it.
          if (!replace) {
            refsInApp += 1;
            return;
          }
          const route = WORK_ROUTES.find((entry) => entry.id === work.ref);
          if (route) works.push(getBuiltInWorkView(route, t, key));
        } else {
          works.push(getListWorkView(work, key));
        }
      });
    }
    groups.push({
      type: "list",
      index: listIndex,
      checkCode: list.checkCode || "",
      skipped: list.skipped || 0,
      error: list.error || null,
      refsInApp,
      masked: works.reduce((sum, work) => sum + (work.masked || 0), 0),
      works
    });
  });
  return groups;
}

export function findWorkView(groups, key) {
  if (!key) return null;
  for (const group of groups) {
    const work = group.works.find((entry) => entry.key === key);
    if (work) return work;
  }
  return null;
}
