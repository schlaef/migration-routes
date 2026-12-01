/**
 * Teachers' own film and literature lists, shared as a link (backlog T6).
 *
 * A list lives only in the link: it is stored in the URL fragment
 *   …/?lang=it#werkliste=v1.<data>
 * The browser never sends the fragment to the server, so nothing is stored or logged anywhere.
 * <data> is the list as compact JSON, compressed with deflate-raw (CompressionStream) and encoded
 * as base64url. "v1." is the format version.
 *
 * Every list is validated before display: texts are trimmed and shortened, links must be https,
 * trailers must be valid YouTube IDs, coordinates must be valid. Invalid entries are skipped.
 */

import { isAllowedLink } from "./link-filter.js";

export const WORK_LIST_PARAM = "werkliste";
export const WORK_LIST_VERSION = "v1";
export const WORK_LIST_KINDS = ["film", "literature", "comic", "documentary", "other"];
export const WORK_LIST_CATEGORIES = [
  "general",
  "sea",
  "desert",
  "mountain",
  "border",
  "detention",
  "exploitation",
  "health",
  "terrain"
];

export const WORK_LIST_LIMITS = {
  lists: 5, // lists per link
  works: 20, // works per list
  stations: 30, // stations per work
  title: 80,
  author: 80,
  language: 30,
  age: 12,
  description: 300,
  link: 300,
  stationName: 60,
  stationText: 300,
  // Links longer than this may be cut by learning platforms and chat apps.
  recommendedLinkLength: 4000,
  // Protection against oversized or manipulated data.
  maxTokenLength: 20000,
  maxDecodedBytes: 100000
};

const YOUTUBE_ID = /^[A-Za-z0-9_-]{11}$/;
const BUILT_IN_ID = /^[A-Za-z0-9_-]{1,40}$/;
// Control characters except tab and newline.
const CONTROL_CHARS = /[\u0000-\u0008\u000B-\u001F\u007F-\u009F​-‏‪-‮⁦-⁩]/g;

export class WorkListError extends Error {
  constructor(code, message) {
    super(message || code);
    this.code = code;
  }
}

// ---------------------------------------------------------------------------------------------
// Field validation
// ---------------------------------------------------------------------------------------------

/**
 * Plain text: control characters removed, whitespace collapsed (newlines kept in long texts),
 * shortened to maxLength characters.
 */
export function cleanText(value, maxLength, { multiline = false } = {}) {
  if (value === undefined || value === null) return "";
  let text = String(value).replace(CONTROL_CHARS, "");
  text = multiline
    ? text.replace(/[ \t]+/g, " ").replace(/\n{3,}/g, "\n\n").trim()
    : text.replace(/\s+/g, " ").trim();
  return [...text].slice(0, maxLength).join("").trim();
}

/** Only absolute https links; returns the normalised link or "". */
export function cleanHttpsUrl(value) {
  const text = cleanText(value, WORK_LIST_LIMITS.link);
  if (!text) return "";
  try {
    const url = new URL(text);
    if (url.protocol !== "https:" || !url.hostname || url.username || url.password) return "";
    return url.href.length <= WORK_LIST_LIMITS.link ? url.href : "";
  } catch {
    return "";
  }
}

/** Domain of a link for display, without "www." stripping so it matches what the browser shows. */
export function getLinkDomain(url) {
  try {
    return new URL(url).hostname;
  } catch {
    return "";
  }
}

/**
 * YouTube ID from a pasted link or a bare ID: youtu.be/<id>, youtube.com/watch?v=<id>,
 * /embed/<id>, /shorts/<id>, /live/<id>, youtube-nocookie.com/embed/<id>. Returns "" otherwise.
 */
export function parseYouTubeId(value) {
  const text = cleanText(value, 300);
  if (!text) return "";
  if (YOUTUBE_ID.test(text)) return text;
  try {
    const url = new URL(text.includes("://") ? text : `https://${text}`);
    const host = url.hostname.replace(/^(www\.|m\.|music\.)/, "");
    let id = "";
    if (host === "youtu.be") {
      id = url.pathname.split("/")[1] || "";
    } else if (host === "youtube.com" || host === "youtube-nocookie.com") {
      if (url.pathname === "/watch") id = url.searchParams.get("v") || "";
      else {
        const match = url.pathname.match(/^\/(embed|shorts|live|v)\/([^/?#]+)/);
        id = match ? match[2] : "";
      }
    }
    return YOUTUBE_ID.test(id) ? id : "";
  } catch {
    return "";
  }
}

function cleanYear(value) {
  const year = Number(String(value ?? "").trim());
  return Number.isInteger(year) && year >= 1000 && year <= 2100 ? year : undefined;
}

function roundCoordinate(value) {
  return Math.round(value * 100) / 100;
}

function cleanCoordinates(value) {
  if (!Array.isArray(value) || value.length < 2) return null;
  const [lon, lat] = value.map(Number);
  if (!Number.isFinite(lon) || !Number.isFinite(lat) || Math.abs(lon) > 180 || Math.abs(lat) > 90) return null;
  return [roundCoordinate(lon), roundCoordinate(lat)];
}

function cleanStation(station) {
  if (!station || typeof station !== "object") return null;
  const coordinates = cleanCoordinates(station.coordinates);
  if (!coordinates) return null;
  return {
    coordinates,
    category: WORK_LIST_CATEGORIES.includes(station.category) ? station.category : "general",
    name: cleanText(station.name, WORK_LIST_LIMITS.stationName),
    text: cleanText(station.text, WORK_LIST_LIMITS.stationText, { multiline: true })
  };
}

/**
 * Validates one work. Returns a clean work or null if it cannot be shown.
 * builtInIds: IDs of the app's own works that may be referenced ({ ref: "<id>" }).
 */
export function cleanWork(work, builtInIds = []) {
  if (!work || typeof work !== "object") return null;
  if (work.ref !== undefined) {
    const ref = String(work.ref);
    return BUILT_IN_ID.test(ref) && builtInIds.includes(ref) ? { ref } : null;
  }

  const title = cleanText(work.title, WORK_LIST_LIMITS.title);
  if (!title) return null;
  const stations = (Array.isArray(work.stations) ? work.stations : [])
    .slice(0, WORK_LIST_LIMITS.stations)
    .map(cleanStation)
    .filter(Boolean);
  const cleaned = {
    kind: WORK_LIST_KINDS.includes(work.kind) ? work.kind : "other",
    title,
    author: cleanText(work.author, WORK_LIST_LIMITS.author),
    year: cleanYear(work.year),
    language: cleanText(work.language, WORK_LIST_LIMITS.language),
    age: cleanText(work.age, WORK_LIST_LIMITS.age),
    description: cleanText(work.description, WORK_LIST_LIMITS.description, { multiline: true }),
    // Links to platforms with inappropriate content are dropped (src/link-filter.js).
    link: isAllowedLink(cleanHttpsUrl(work.link)) ? cleanHttpsUrl(work.link) : "",
    trailer: parseYouTubeId(work.trailer),
    stations
  };
  if (cleaned.year === undefined) delete cleaned.year;
  return cleaned;
}

/**
 * Validates a whole list. Returns { works, skipped } where skipped counts dropped entries.
 */
export function cleanWorkList(works, builtInIds = []) {
  const input = Array.isArray(works) ? works : [];
  const cleaned = input.slice(0, WORK_LIST_LIMITS.works).map((work) => cleanWork(work, builtInIds));
  const valid = cleaned.filter(Boolean);
  return { works: valid, skipped: input.length - valid.length };
}

// ---------------------------------------------------------------------------------------------
// Compact JSON (short keys keep the link short)
// ---------------------------------------------------------------------------------------------

export function toCompact(works) {
  return {
    w: works.map((work) => {
      if (work.ref) return { r: work.ref };
      const compact = { k: work.kind, t: work.title };
      if (work.author) compact.a = work.author;
      if (work.year !== undefined) compact.y = work.year;
      if (work.language) compact.l = work.language;
      if (work.age) compact.g = work.age;
      if (work.description) compact.d = work.description;
      if (work.link) compact.u = work.link;
      if (work.trailer) compact.v = work.trailer;
      if (work.stations?.length) {
        compact.s = work.stations.map((station) => {
          const entry = [station.coordinates[0], station.coordinates[1], station.category];
          if (station.name || station.text) entry.push(station.name || "");
          if (station.text) entry.push(station.text);
          return entry;
        });
      }
      return compact;
    })
  };
}

export function fromCompact(data) {
  const works = Array.isArray(data?.w) ? data.w : [];
  return works.map((entry) => {
    if (!entry || typeof entry !== "object") return null;
    if (entry.r !== undefined) return { ref: entry.r };
    return {
      kind: entry.k,
      title: entry.t,
      author: entry.a,
      year: entry.y,
      language: entry.l,
      age: entry.g,
      description: entry.d,
      link: entry.u,
      trailer: entry.v,
      stations: (Array.isArray(entry.s) ? entry.s : []).map((station) =>
        Array.isArray(station)
          ? { coordinates: [station[0], station[1]], category: station[2], name: station[3], text: station[4] }
          : null
      )
    };
  });
}

// ---------------------------------------------------------------------------------------------
// Encoding: JSON → deflate-raw → base64url
// ---------------------------------------------------------------------------------------------

function bytesToBase64Url(bytes) {
  let binary = "";
  for (let i = 0; i < bytes.length; i += 0x8000) {
    binary += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  }
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function base64UrlToBytes(text) {
  if (!/^[A-Za-z0-9_-]*$/.test(text)) throw new WorkListError("corrupt");
  const base64 = text.replace(/-/g, "+").replace(/_/g, "/");
  let binary;
  try {
    binary = atob(base64 + "=".repeat((4 - (base64.length % 4)) % 4));
  } catch {
    throw new WorkListError("corrupt");
  }
  return Uint8Array.from(binary, (char) => char.charCodeAt(0));
}

async function readAll(stream, maxBytes) {
  const reader = stream.getReader();
  const chunks = [];
  let total = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    total += value.length;
    if (total > maxBytes) {
      await reader.cancel().catch(() => {});
      throw new WorkListError("tooLarge");
    }
    chunks.push(value);
  }
  const result = new Uint8Array(total);
  let offset = 0;
  for (const chunk of chunks) {
    result.set(chunk, offset);
    offset += chunk.length;
  }
  return result;
}

function requireCompressionStreams() {
  // Missing in old browsers (e.g. Safari before 16.4).
  if (typeof CompressionStream === "undefined" || typeof DecompressionStream === "undefined") {
    throw new WorkListError("unsupported");
  }
}

async function deflate(bytes) {
  requireCompressionStreams();
  const stream = new Blob([bytes]).stream().pipeThrough(new CompressionStream("deflate-raw"));
  return readAll(stream, Number.MAX_SAFE_INTEGER);
}

async function inflate(bytes) {
  requireCompressionStreams();
  try {
    const stream = new Blob([bytes]).stream().pipeThrough(new DecompressionStream("deflate-raw"));
    return await readAll(stream, WORK_LIST_LIMITS.maxDecodedBytes);
  } catch (error) {
    if (error instanceof WorkListError) throw error;
    throw new WorkListError("corrupt");
  }
}

/**
 * Validates and encodes a list. Returns the token "v1.<data>" for the link.
 */
export async function encodeWorkList(works, builtInIds = []) {
  const { works: cleaned } = cleanWorkList(works, builtInIds);
  const json = JSON.stringify(toCompact(cleaned));
  const compressed = await deflate(new TextEncoder().encode(json));
  return `${WORK_LIST_VERSION}.${bytesToBase64Url(compressed)}`;
}

/**
 * Decodes and validates a token. Returns { works, skipped }.
 * Throws WorkListError with code "version", "corrupt" or "tooLarge".
 */
export async function decodeWorkList(token, builtInIds = []) {
  const text = String(token ?? "").trim();
  if (text.length > WORK_LIST_LIMITS.maxTokenLength) throw new WorkListError("tooLarge");
  const dot = text.indexOf(".");
  if (dot < 1) throw new WorkListError("corrupt");
  if (text.slice(0, dot) !== WORK_LIST_VERSION) throw new WorkListError("version");
  const bytes = await inflate(base64UrlToBytes(text.slice(dot + 1)));
  let data;
  try {
    data = JSON.parse(new TextDecoder("utf-8", { fatal: true }).decode(bytes));
  } catch {
    throw new WorkListError("corrupt");
  }
  if (!data || typeof data !== "object" || !Array.isArray(data.w)) throw new WorkListError("corrupt");
  const result = cleanWorkList(fromCompact(data), builtInIds);
  return { ...result, skipped: result.skipped + Math.max(0, data.w.length - WORK_LIST_LIMITS.works) };
}

// ---------------------------------------------------------------------------------------------
// Check code: short fingerprint of the content, the same in every language
// ---------------------------------------------------------------------------------------------

// Crockford base32 without I, L, O, U: easy to read aloud and to compare.
const CODE_ALPHABET = "0123456789ABCDEFGHJKMNPQRSTVWXYZ";

/**
 * Six-character code such as "K7M-4QP", derived from the validated content (SHA-256).
 * Any change to the list gives a different code; the same content always gives the same code.
 */
export async function getCheckCode(works, builtInIds = []) {
  const { works: cleaned } = cleanWorkList(works, builtInIds);
  const bytes = new TextEncoder().encode(JSON.stringify(toCompact(cleaned)));
  const hash = new Uint8Array(await crypto.subtle.digest("SHA-256", bytes));
  // First 30 bits → 6 characters of 5 bits.
  let bits = 0;
  for (let i = 0; i < 4; i += 1) bits = bits * 256 + hash[i];
  bits = Math.floor(bits / 4);
  let code = "";
  for (let i = 0; i < 6; i += 1) {
    code = CODE_ALPHABET[bits % 32] + code;
    bits = Math.floor(bits / 32);
  }
  return `${code.slice(0, 3)}-${code.slice(3)}`;
}

/**
 * Decodes all tokens of a link. Each list: { works, skipped, checkCode } or { works: [], error }.
 */
export async function loadWorkLists(tokens, builtInIds = []) {
  return Promise.all(
    tokens.map(async (token) => {
      try {
        const { works, skipped } = await decodeWorkList(token, builtInIds);
        return { token, works, skipped, checkCode: await getCheckCode(works, builtInIds) };
      } catch (error) {
        return { token, works: [], skipped: 0, error: error instanceof WorkListError ? error.code : "corrupt" };
      }
    })
  );
}

// ---------------------------------------------------------------------------------------------
// Links
// ---------------------------------------------------------------------------------------------

/**
 * Tokens from a URL fragment ("#werkliste=v1.…&werkliste=v1.…"), at most WORK_LIST_LIMITS.lists.
 */
export function readWorkListTokens(hash = "") {
  const text = String(hash).replace(/^#/, "");
  if (!text) return [];
  return new URLSearchParams(text)
    .getAll(WORK_LIST_PARAM)
    .map((token) => token.trim())
    .filter(Boolean)
    .slice(0, WORK_LIST_LIMITS.lists);
}

/**
 * Tokens from text pasted by a teacher: a full app link, only the fragment, or a bare token.
 */
export function extractWorkListTokens(text) {
  const input = String(text ?? "").trim();
  if (!input) return [];
  const hashIndex = input.indexOf("#");
  if (hashIndex >= 0) return readWorkListTokens(input.slice(hashIndex));
  if (input.startsWith(`${WORK_LIST_PARAM}=`)) return readWorkListTokens(input);
  return /^v\d+\.[A-Za-z0-9_-]+$/.test(input) ? [input] : [];
}

/**
 * Link for students: the current page without the builder parameter, with the list in the fragment.
 * Other parameters (lang, hilfen, back, …) are kept.
 */
export function buildWorkListLink(currentHref, tokens) {
  const url = new URL(currentHref);
  url.searchParams.delete("werkliste-erstellen");
  url.hash = tokens.map((token) => `${WORK_LIST_PARAM}=${token}`).join("&");
  return url.href;
}

/**
 * Link that opens the builder with a list loaded (for editing later).
 */
export function buildWorkListEditLink(currentHref, tokens) {
  const url = new URL(buildWorkListLink(currentHref, tokens));
  url.search = url.search ? `${url.search}&werkliste-erstellen` : "?werkliste-erstellen";
  return url.href;
}
