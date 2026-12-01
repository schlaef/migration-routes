import test from "node:test";
import assert from "node:assert/strict";
import {
  WORK_LIST_LIMITS,
  buildWorkListEditLink,
  buildWorkListLink,
  cleanHttpsUrl,
  cleanText,
  cleanWork,
  cleanWorkList,
  decodeWorkList,
  encodeWorkList,
  extractWorkListTokens,
  getCheckCode,
  getLinkDomain,
  parseYouTubeId,
  readWorkListTokens
} from "../src/work-lists.js";

const BUILT_IN = ["ioCapitano", "coccodrilli"];

const sampleWork = {
  kind: "literature",
  title: "  Ein Buch  ",
  author: "Eine Autorin",
  year: "2019",
  language: "Deutsch",
  age: "14+",
  description: "Kurze Beschreibung in eigenen Worten.",
  link: "https://www.verlag.example/buch",
  trailer: "https://youtu.be/ZRY2NZp-W8M",
  stations: [
    { coordinates: [13.4049, 52.5200], category: "border", name: "Berlin", text: "Ankunft" },
    { coordinates: [7.45, 46.95], category: "unknown", name: "Bern" }
  ]
};

test("works are cleaned: trimmed texts, https links, YouTube IDs, rounded coordinates", () => {
  const work = cleanWork(sampleWork, BUILT_IN);
  assert.equal(work.title, "Ein Buch");
  assert.equal(work.year, 2019);
  assert.equal(work.trailer, "ZRY2NZp-W8M");
  assert.equal(work.link, "https://www.verlag.example/buch");
  assert.deepEqual(work.stations[0].coordinates, [13.4, 52.52]);
  assert.equal(work.stations[1].category, "general", "unknown categories fall back to general");
});

test("works without title, unknown references and invalid stations are skipped", () => {
  const { works, skipped } = cleanWorkList(
    [
      { title: "   " },
      { ref: "ioCapitano" },
      { ref: "doesNotExist" },
      { title: "Ok", stations: [{ coordinates: [200, 10] }, { coordinates: ["a", 1] }, { coordinates: [10, 10] }] }
    ],
    BUILT_IN
  );
  assert.equal(works.length, 2);
  assert.equal(skipped, 2);
  assert.deepEqual(works[0], { ref: "ioCapitano" });
  assert.equal(works[1].stations.length, 1);
  assert.equal(works[1].kind, "other");
});

test("texts are limited and stripped of control characters", () => {
  assert.equal(cleanText("a\u0000b‮c   d", 10), "abc d");
  assert.equal([...cleanText("x".repeat(500), WORK_LIST_LIMITS.title)].length, WORK_LIST_LIMITS.title);
  assert.equal(cleanText("Zeile 1\n\n\n\nZeile 2", 100, { multiline: true }), "Zeile 1\n\nZeile 2");
});

test("only https links are accepted", () => {
  assert.equal(cleanHttpsUrl("http://example.org"), "");
  assert.equal(cleanHttpsUrl("javascript:alert(1)"), "");
  assert.equal(cleanHttpsUrl("https://user:pw@example.org"), "");
  assert.equal(cleanHttpsUrl("https://example.org/a b"), "https://example.org/a%20b");
  assert.equal(getLinkDomain("https://www.example.org/x"), "www.example.org");
});

test("YouTube IDs are read from common link forms", () => {
  for (const input of [
    "ZRY2NZp-W8M",
    "https://www.youtube.com/watch?v=ZRY2NZp-W8M&t=10s",
    "https://youtu.be/ZRY2NZp-W8M?si=abc",
    "youtube.com/embed/ZRY2NZp-W8M",
    "https://www.youtube-nocookie.com/embed/ZRY2NZp-W8M",
    "https://m.youtube.com/shorts/ZRY2NZp-W8M"
  ]) {
    assert.equal(parseYouTubeId(input), "ZRY2NZp-W8M", input);
  }
  assert.equal(parseYouTubeId("https://vimeo.com/12345678901"), "");
  assert.equal(parseYouTubeId("https://evil.example/watch?v=ZRY2NZp-W8M"), "");
});

test("a list survives encoding and decoding", async () => {
  const works = [{ ref: "coccodrilli" }, sampleWork];
  const token = await encodeWorkList(works, BUILT_IN);
  assert.match(token, /^v1\.[A-Za-z0-9_-]+$/);
  const decoded = await decodeWorkList(token, BUILT_IN);
  assert.equal(decoded.skipped, 0);
  assert.deepEqual(decoded.works, cleanWorkList(works, BUILT_IN).works);
});

test("corrupt, cut, oversized or unknown-version tokens are rejected with a code", async () => {
  const token = await encodeWorkList([sampleWork], BUILT_IN);
  await assert.rejects(decodeWorkList("v9." + token.slice(3), BUILT_IN), { code: "version" });
  await assert.rejects(decodeWorkList(token.slice(0, token.length - 8), BUILT_IN), { code: "corrupt" });
  await assert.rejects(decodeWorkList("v1.***", BUILT_IN), { code: "corrupt" });
  await assert.rejects(decodeWorkList("nonsense", BUILT_IN), { code: "corrupt" });
  await assert.rejects(decodeWorkList("v1." + "A".repeat(30000), BUILT_IN), { code: "tooLarge" });
});

test("a compressed bomb is stopped at the size limit", async () => {
  const huge = JSON.stringify({ w: [{ k: "film", t: "x", d: "a".repeat(500000) }] });
  const stream = new Blob([new TextEncoder().encode(huge)]).stream().pipeThrough(new CompressionStream("deflate-raw"));
  const bytes = new Uint8Array(await new Response(stream).arrayBuffer());
  const token = "v1." + Buffer.from(bytes).toString("base64url");
  assert.ok(token.length < WORK_LIST_LIMITS.maxTokenLength);
  await assert.rejects(decodeWorkList(token, BUILT_IN), { code: "tooLarge" });
});

test("the check code is stable for the same content and changes with any change", async () => {
  const code = await getCheckCode([sampleWork], BUILT_IN);
  assert.match(code, /^[0-9A-HJKMNP-TV-Z]{3}-[0-9A-HJKMNP-TV-Z]{3}$/);
  assert.equal(await getCheckCode([{ ...sampleWork }], BUILT_IN), code);
  assert.notEqual(await getCheckCode([{ ...sampleWork, title: "Ein Buch!" }], BUILT_IN), code);
});

test("tokens are read from fragments and pasted links", async () => {
  assert.deepEqual(readWorkListTokens("#werkliste=v1.abc&werkliste=v1.def&x=1"), ["v1.abc", "v1.def"]);
  assert.deepEqual(readWorkListTokens(""), []);
  assert.deepEqual(extractWorkListTokens("https://x.example/app/?lang=it#werkliste=v1.abc"), ["v1.abc"]);
  assert.deepEqual(extractWorkListTokens("werkliste=v1.abc"), ["v1.abc"]);
  assert.deepEqual(extractWorkListTokens("v1.abc_-"), ["v1.abc_-"]);
  assert.deepEqual(extractWorkListTokens("hello"), []);
  assert.equal(readWorkListTokens("#" + Array(9).fill("werkliste=v1.a").join("&")).length, WORK_LIST_LIMITS.lists);
});

test("student links drop the builder parameter and keep the others", () => {
  const href = "https://schlaef.github.io/migration-routes/?lang=it&werkliste-erstellen#old";
  assert.equal(
    buildWorkListLink(href, ["v1.abc"]),
    "https://schlaef.github.io/migration-routes/?lang=it#werkliste=v1.abc"
  );
  assert.equal(
    buildWorkListEditLink(href, ["v1.abc"]),
    "https://schlaef.github.io/migration-routes/?lang=it&werkliste-erstellen#werkliste=v1.abc"
  );
  assert.equal(
    buildWorkListEditLink("https://a.example/app/?werkliste-erstellen", ["v1.x"]),
    "https://a.example/app/?werkliste-erstellen#werkliste=v1.x"
  );
});

import { buildWorkGroups, findWorkView } from "../src/work-views.js";

const fakeT = (key, options) => (options?.returnObjects ? [] : key);

test("work groups: app works first, list works after; references are not shown twice", () => {
  const lists = [{ works: [{ ref: "ioCapitano" }, cleanWork(sampleWork, BUILT_IN)], skipped: 1, checkCode: "ABC-DEF" }];
  const groups = buildWorkGroups({ lists, t: fakeT });
  assert.equal(groups[0].type, "app");
  assert.equal(groups[1].type, "list");
  assert.equal(groups[1].works.length, 1);
  assert.equal(groups[1].refsInApp, 1);
  const work = groups[1].works[0];
  assert.equal(work.title, "Ein Buch");
  assert.equal(work.meta, "Eine Autorin, 2019");
  assert.equal(work.trailerUrl, "https://www.youtube.com/watch?v=ZRY2NZp-W8M");
  assert.deepEqual(work.videos, [], "list trailers are never embedded");
  assert.equal(work.linkDomain, "www.verlag.example");
  assert.equal(findWorkView(groups, work.key), work);
});

test("work groups: replace mode shows only the lists, including referenced app works", () => {
  const lists = [{ works: [{ ref: "coccodrilli" }, cleanWork(sampleWork, BUILT_IN)], skipped: 0 }];
  const groups = buildWorkGroups({ lists, mode: "ersetzen", t: fakeT });
  assert.equal(groups.length, 1);
  assert.equal(groups[0].works[0].builtInId, "coccodrilli");
  assert.equal(groups[0].works.length, 2);
});

test("work groups: a list that failed to load keeps the app works, even in replace mode", () => {
  const groups = buildWorkGroups({ lists: [{ works: [], error: "corrupt" }], mode: "ersetzen", t: fakeT });
  assert.equal(groups[0].type, "app");
  assert.equal(groups[1].error, "corrupt");
});

import { loadWorkLists } from "../src/work-lists.js";

test("loadWorkLists returns one entry per token, with check code or error code", async () => {
  const token = await encodeWorkList([sampleWork], BUILT_IN);
  const [ok, broken] = await loadWorkLists([token, "v1.!!"], BUILT_IN);
  assert.equal(ok.works.length, 1);
  assert.equal(ok.checkCode, await getCheckCode([sampleWork], BUILT_IN));
  assert.equal(broken.error, "corrupt");
  assert.deepEqual(broken.works, []);
});

test("filters: blocked platforms are dropped on load, swear words masked in the class view", async () => {
  const token = await encodeWorkList(
    [{ kind: "film", title: "Scheisse Film", link: "https://kinox.to/x", stations: [{ coordinates: [1, 1], name: "fuck" }] }],
    BUILT_IN
  );
  const { works } = await decodeWorkList(token, BUILT_IN);
  assert.equal(works[0].link, "", "piracy link removed");
  const groups = buildWorkGroups({ lists: [{ works, skipped: 0 }], t: fakeT });
  const view = groups[1].works[0];
  assert.equal(view.title, "*** Film");
  assert.equal(view.stations[0].name, "***");
  assert.equal(groups[1].masked, 2);
});
