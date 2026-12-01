/**
 * Filter for links in teachers' work lists: blocks platforms with inappropriate content.
 *
 * Like the swear word filter only a hurdle: no list can be complete. Blocked are
 * - adult content, gore and shock sites,
 * - piracy streaming and download sites (unauthorised copies of films and books),
 * - anonymous image boards,
 * - link shorteners (they hide the real destination),
 * - bare IP addresses and hosts without a real domain.
 * Trailers are separately limited to YouTube IDs (src/work-lists.js).
 */

const BLOCKED_DOMAINS = {
  adult: [
    "pornhub.com", "xvideos.com", "xnxx.com", "xhamster.com", "redtube.com", "youporn.com", "tube8.com",
    "spankbang.com", "eporner.com", "brazzers.com", "onlyfans.com", "fansly.com", "chaturbate.com",
    "stripchat.com", "livejasmin.com", "cam4.com", "bongacams.com", "myfreecams.com", "motherless.com",
    "rule34.xxx", "e-hentai.org", "nhentai.net", "hentaihaven.xxx", "literotica.com"
  ],
  shock: [
    "liveleak.com", "bestgore.com", "bestgore.fun", "theync.com", "kaotic.com", "documentingreality.com",
    "goregrish.com", "crazyshit.com", "efukt.com", "seegore.com", "watchpeopledie.tv", "gorecenter.com"
  ],
  piracy: [
    "thepiratebay.org", "1337x.to", "rarbg.to", "yts.mx", "kinox.to", "kinox.ac", "kinox.am", "movie4k.to",
    "s.to", "bs.to", "serienstream.to", "streamcloud.eu", "fmovies.to", "lookmovie2.to", "sci-hub.se",
    "sci-hub.ru", "z-lib.org", "z-library.sk", "annas-archive.org", "libgen.is", "libgen.rs", "libgen.li"
  ],
  boards: ["4chan.org", "4channel.org", "8kun.top", "8chan.moe", "kiwifarms.net"],
  shortener: [
    "bit.ly", "tinyurl.com", "t.co", "goo.gl", "ow.ly", "is.gd", "buff.ly", "rebrand.ly", "cutt.ly",
    "shorturl.at", "tiny.cc", "rb.gy", "t.ly", "s.id", "v.gd", "shorte.st", "adf.ly", "linktr.ee"
  ]
};

// Parts of host names that point to such platforms (e.g. "best-porn-tube.example").
const BLOCKED_HOST_PARTS = {
  adult: ["porn", "xxx", "hentai", "nsfw", "camgirl", "xvideo", "onlyfan"],
  shock: ["gore", "snuff"],
  piracy: ["123movies", "putlocker", "soap2day", "solarmovie", "gomovies", "libgen", "torrent", "warez"]
};

const BLOCKED_TLDS = { adult: ["xxx", "porn", "sex", "adult"], other: ["onion"] };

/**
 * Reason why a link is blocked ("adult", "shock", "piracy", "boards", "shortener", "address"),
 * or "" if it may be shown.
 */
export function getBlockedLinkReason(link) {
  let host;
  try {
    host = new URL(link).hostname.toLowerCase().replace(/\.$/, "");
  } catch {
    return "address";
  }
  if (!host.includes(".") || /^[\d.]+$/.test(host) || host.startsWith("[")) return "address";

  for (const [reason, domains] of Object.entries(BLOCKED_DOMAINS)) {
    if (domains.some((domain) => host === domain || host.endsWith(`.${domain}`))) return reason;
  }
  const tld = host.split(".").pop();
  for (const [reason, tlds] of Object.entries(BLOCKED_TLDS)) {
    if (tlds.includes(tld)) return reason === "other" ? "address" : reason;
  }
  const name = host.replace(/[.-]/g, "");
  for (const [reason, parts] of Object.entries(BLOCKED_HOST_PARTS)) {
    if (parts.some((part) => name.includes(part))) return reason;
  }
  return "";
}

export function isAllowedLink(link) {
  return getBlockedLinkReason(link) === "";
}
