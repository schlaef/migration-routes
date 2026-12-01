import test from "node:test";
import assert from "node:assert/strict";
import { getBlockedLinkReason, isAllowedLink } from "../src/link-filter.js";

test("platforms with inappropriate content are blocked, including subdomains", () => {
  assert.equal(getBlockedLinkReason("https://www.pornhub.com/view"), "adult");
  assert.equal(getBlockedLinkReason("https://de.xhamster.com/"), "adult");
  assert.equal(getBlockedLinkReason("https://some-free-porn-tube.example/x"), "adult");
  assert.equal(getBlockedLinkReason("https://anything.xxx/"), "adult");
  assert.equal(getBlockedLinkReason("https://bestgore.fun/"), "shock");
  assert.equal(getBlockedLinkReason("https://kinox.to/Stream/Io_Capitano.html"), "piracy");
  assert.equal(getBlockedLinkReason("https://ww1.123movies.example/"), "piracy");
  assert.equal(getBlockedLinkReason("https://boards.4chan.org/b/"), "boards");
  assert.equal(getBlockedLinkReason("https://bit.ly/3abcd"), "shortener");
  assert.equal(getBlockedLinkReason("https://192.168.1.10/"), "address");
  assert.equal(getBlockedLinkReason("https://localhost/"), "address");
});

test("normal publisher, distributor and information pages are allowed", () => {
  for (const link of [
    "https://www.01distribution.it/film/io-capitano",
    "https://www.hanser-literaturverlage.de/",
    "https://www.youtube.com/@01distribution",
    "https://www.srf.ch/kultur",
    "https://en.wikipedia.org/wiki/Io_capitano",
    "https://www.essex.ac.uk/",
    "https://www.bitly-alternative.example.org/" // only the exact shortener domains are blocked
  ]) {
    assert.ok(isAllowedLink(link), link);
  }
});
