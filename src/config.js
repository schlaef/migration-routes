/**
 * Configuration module for Refugee Migration Routes Analyzer
 * All non-static values are configurable here and can be overridden via URL query parameters
 * (e.g., ?webmap=ID&buffer=50&unit=kilometers&layer=route-obstacles).
 */

export const DEFAULT_CONFIG = {
  // ArcGIS Online WebMap Item ID
  // Can be configured to any webmap containing the route-obstacles layer
  webmapId: "5688732d6f59462c842d450b5c9bb584",
  // Thumbnail for the WebMap's basemap (Charted Territory), shown by the basemap toggle when the
  // satellite basemap is active. Public item, so no token is needed. Only used if the basemap has none.
  basemapThumbnailUrl:
    "https://www.arcgis.com/sharing/rest/content/items/769a0b99ce9d4fd5bbc8a6a0c1231c1f/info/thumbnail/Charted_Territory.jpeg",

  // Portal URL for ArcGIS Online or ArcGIS Enterprise
  portalUrl: "https://www.arcgis.com",

  // Optional ArcGIS API Key (if required by your organization)
  apiKey: "",

  // Layer title in the WebMap that contains the invisible route obstacles
  obstacleLayerTitle: "Routenschwierigkeiten",

  // Buffer distance around the user's sketched migration route
  bufferDistance: 30,

  // Buffer distance unit (supports: 'kilometers', 'miles', 'meters', 'nautical-miles')
  bufferUnit: "kilometers",

  // Attribute field names for obstacle data with fallback search
  weightField: "Weight",
  descriptionField: "Description",
  titleField: "Title",
  categoryField: "ObstacleType",

  // Show embedded videos (documentaries, film clips) in the category summary.
  // Videos are only loaded from YouTube after a click (privacy-enhanced mode).
  showVideos: true,

  // Scaffolding help offered while drawing:
  // 0 = no help layers, 1 = orientation (border crossings, EU), 2 = also real IOM routes
  helpLevel: 2,

  // Imprint shown in the window «Licences & sources» (plain text, line breaks allowed).
  // Empty: no imprint section. Not configurable via URL parameters.
  imprint: "",

  // Offer the comparison with routes from film and literature after the analysis
  showWorkRoutes: true,
  // Teachers' lists from the link: "ergaenzen" (after the app's works) or "ersetzen" (only the lists).
  workListMode: "ergaenzen",
  // true with ?werkliste-erstellen: the panel shows the builder for teachers' lists.
  workListBuilder: false,

  // Initial map center [longitude, latitude] focusing on Mediterranean, Middle East, North Africa, Europe
  defaultCenter: [18.0, 34.0],

  // Initial map zoom level
  defaultZoom: 5,

  // UI and branding text
  appTitle: "Refugee Migration Routes Analyzer",
  appSubtitle: "Analyzing the unseen obstacles and perils faced on journeys into Europe",

  // Journey risk classification thresholds (sum of intersected obstacle weights)
  riskThresholds: {
    low: 15,
    moderate: 35,
    high: 60
    // Above high is categorized as 'Critical / Extreme'
  },

  // Color schemes for visualization
  colors: {
    route: "#ff8c00", // Warm orange for sketched migration route
    routeWidth: 3,
    bufferFill: "rgba(255, 140, 0, 0.18)", // Semi-transparent buffer zone
    bufferOutline: "rgba(255, 140, 0, 0.65)"
  }
};

const STORAGE_KEY = "migration_routes_analyzer_config";

/**
 * Parses configuration overrides from URL query parameters.
 * Supported query params:
 * - webmap / webmapId
 * - buffer / bufferDist / bufferDistance
 * - unit / bufferUnit
 * - layer / obstacleLayer / obstacleLayerTitle
 * - weightField
 * - descField / descriptionField
 * - titleField
 * - categoryField
 * - portalUrl
 * - apiKey
 * - videos (on/off, true/false, 1/0)
 * - hilfen / help / helpLevel (0, 1 or 2)
 * - werke / works (on/off)
 * - werkliste-modus (ergaenzen | ersetzen): teachers' lists from the link extend or replace the app's works
 * - werkliste-erstellen (no value): opens the builder for teachers' lists
 * Teachers' lists themselves are read from the URL fragment (#werkliste=…), see src/work-lists.js.
 */
export function parseUrlParams(searchString = "") {
  const overrides = {};
  const query = searchString.startsWith("?") ? searchString.slice(1) : searchString;
  if (!query) return overrides;

  const params = new URLSearchParams(query);

  if (params.has("webmap") || params.has("webmapId")) {
    overrides.webmapId = params.get("webmap") || params.get("webmapId");
  }

  if (params.has("buffer") || params.has("bufferDist") || params.has("bufferDistance")) {
    const val = parseFloat(params.get("buffer") || params.get("bufferDist") || params.get("bufferDistance"));
    if (!isNaN(val) && val > 0) {
      overrides.bufferDistance = val;
    }
  }

  if (params.has("unit") || params.has("bufferUnit")) {
    const unit = (params.get("unit") || params.get("bufferUnit")).toLowerCase();
    const validUnits = ["kilometers", "miles", "meters", "nautical-miles"];
    if (validUnits.includes(unit)) {
      overrides.bufferUnit = unit;
    }
  }

  if (params.has("layer") || params.has("obstacleLayer") || params.has("obstacleLayerTitle")) {
    overrides.obstacleLayerTitle = params.get("layer") || params.get("obstacleLayer") || params.get("obstacleLayerTitle");
  }

  if (params.has("weightField")) overrides.weightField = params.get("weightField");
  if (params.has("descField") || params.has("descriptionField")) {
    overrides.descriptionField = params.get("descField") || params.get("descriptionField");
  }
  if (params.has("titleField")) overrides.titleField = params.get("titleField");
  if (params.has("categoryField")) overrides.categoryField = params.get("categoryField");
  if (params.has("portalUrl")) overrides.portalUrl = params.get("portalUrl");
  if (params.has("apiKey")) overrides.apiKey = params.get("apiKey");

  const helpValue = params.get("hilfen") ?? params.get("help") ?? params.get("helpLevel");
  if (helpValue !== null && /^[0-2]$/.test(helpValue.trim())) {
    overrides.helpLevel = Number(helpValue.trim());
  }

  const worksValue = (params.get("werke") ?? params.get("works"))?.toLowerCase();
  if (["off", "false", "0", "no", "nein", "aus"].includes(worksValue)) overrides.showWorkRoutes = false;
  if (["on", "true", "1", "yes", "ja", "ein"].includes(worksValue)) overrides.showWorkRoutes = true;

  const listMode = (params.get("werkliste-modus") ?? "").trim().toLowerCase();
  if (["ergaenzen", "ergänzen", "add"].includes(listMode)) overrides.workListMode = "ergaenzen";
  if (["ersetzen", "replace"].includes(listMode)) overrides.workListMode = "ersetzen";
  if (params.has("werkliste-erstellen")) overrides.workListBuilder = true;

  if (params.has("videos")) {
    const value = params.get("videos").toLowerCase();
    if (["off", "false", "0", "no", "nein", "aus"].includes(value)) overrides.showVideos = false;
    if (["on", "true", "1", "yes", "ja", "ein"].includes(value)) overrides.showVideos = true;
  }

  return overrides;
}

/**
 * Removes settings saved by the former settings dialog. They would otherwise keep
 * overriding the defaults without any way to see or reset them.
 */
export function clearSavedConfig(storage = typeof window !== "undefined" ? window.localStorage : null) {
  try {
    storage?.removeItem(STORAGE_KEY);
  } catch {
    // Storage may be unavailable (private mode); nothing to clean up then.
  }
}

/**
 * Returns the effective configuration: DEFAULT_CONFIG, overridden by URL query parameters.
 */
export function getConfig(searchString = "") {
  const urlOverrides = parseUrlParams(
    searchString || (typeof window !== "undefined" && window.location ? window.location.search : "")
  );
  clearSavedConfig();

  return {
    ...DEFAULT_CONFIG,
    ...urlOverrides,
    // Ensure nested objects remain safely merged
    riskThresholds: {
      ...DEFAULT_CONFIG.riskThresholds,
      ...(urlOverrides.riskThresholds || {})
    },
    colors: {
      ...DEFAULT_CONFIG.colors,
      ...(urlOverrides.colors || {})
    }
  };
}

// Global browser window attachment for compatibility with non-module scripts
if (typeof window !== "undefined") {
  window.AppConfig = {
    DEFAULT_CONFIG,
    parseUrlParams,
    getConfig
  };
}
