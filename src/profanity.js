/**
 * Simple filter for crude swear words and slurs in teachers' work lists (de, fr, it, en).
 *
 * Only a hurdle against obvious mischief, not a protection: it cannot catch every spelling, and it
 * deliberately leaves out words that also occur in normal or literary texts (e.g. "Dick" in Moby Dick,
 * "Troia", "bite", "bastard"), to avoid blocking legitimate descriptions of works about flight.
 *
 * Matching works on normalised words: lower case, accents removed, common digit/symbol substitutions
 * (0→o, 1→i, 3→e, 4→a, 5→s, 7→t, @→a, $→s) and letters repeated three or more times shortened.
 */

// "word": the whole word must match. "prefix": words starting with it (e.g. fick → ficken, fickt).
const WORDS = {
  word: [
    // de
    "arsch", "hure", "huren", "fotze", "fotzen", "schlampe", "schlampen", "wichser", "spast", "spasti",
    "missgeburt", "neger", "kanake", "kanaken", "schwuchtel", "scheisse", "scheiss", "scheiß", "scheiße",
    // fr
    "putain", "pute", "putes", "salope", "salopes", "connard", "connards", "connasse", "encule", "enculee",
    "encules", "merde", "pede", "pedes", "bougnoule", "bougnoules", "niquer", "nique", "ntm", "fdp",
    // it
    "cazzo", "cazzi", "stronzo", "stronza", "stronzi", "vaffanculo", "fanculo", "puttana", "puttane",
    "coglione", "coglioni", "merda", "frocio", "froci", "troie",
    // en
    "shit", "shitty", "bitch", "bitches", "cunt", "cunts", "asshole", "assholes", "whore", "whores",
    "slut", "sluts", "nigger", "niggers", "nigga", "faggot", "faggots", "fag", "retard", "wanker",
    "twat", "pussy", "motherfucker"
  ],
  prefix: ["fick", "fuck", "wichs", "hurensohn", "arschloch", "scheiss", "enculer", "cazz", "incazz", "motherfuck", "bullshit"]
};

const SUBSTITUTIONS = { 0: "o", 1: "i", 3: "e", 4: "a", 5: "s", 7: "t", "@": "a", $: "s" };

export function normalizeWord(word) {
  return String(word)
    .toLowerCase()
    .replace(/ß/g, "ss")
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[013457@$]/g, (char) => SUBSTITUTIONS[char])
    .replace(/(.)\1{2,}/g, "$1");
}

const WORD_SET = new Set(WORDS.word.map(normalizeWord));
const PREFIXES = WORDS.prefix.map(normalizeWord);

// Words: letters, digits and the substituted symbols, so "sh1t" and "@sshole" are one word.
const WORD_PATTERN = /[\p{L}\p{N}@$]+/gu;

function isBad(word) {
  const normalized = normalizeWord(word);
  if (normalized.length < 3) return false;
  return WORD_SET.has(normalized) || PREFIXES.some((prefix) => normalized.startsWith(prefix));
}

/** Offensive words found in a text (as written), e.g. ["Sch31sse"]. */
export function findProfanity(text) {
  if (!text) return [];
  return [...String(text).matchAll(WORD_PATTERN)].map((match) => match[0]).filter(isBad);
}

export function containsProfanity(text) {
  return findProfanity(text).length > 0;
}

/** Replaces offensive words with "***". Returns { text, count }. */
export function maskProfanity(text) {
  if (!text) return { text: text || "", count: 0 };
  let count = 0;
  const masked = String(text).replace(WORD_PATTERN, (word) => {
    if (!isBad(word)) return word;
    count += 1;
    return "***";
  });
  return { text: masked, count };
}
