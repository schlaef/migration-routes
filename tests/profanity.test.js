import test from "node:test";
import assert from "node:assert/strict";
import { containsProfanity, findProfanity, maskProfanity } from "../src/profanity.js";

test("obvious swear words in all four languages are found", () => {
  for (const text of ["Das ist Scheiße", "du Hurensohn", "fickt euch", "quel connard", "va te faire enculer", "che cazzo", "vaffanculo!", "what the fuck", "you bitch"]) {
    assert.ok(containsProfanity(text), text);
  }
});

test("simple disguises are caught", () => {
  assert.deepEqual(findProfanity("so ein sch31sse film"), ["sch31sse"]);
  assert.ok(containsProfanity("FUUUUCK"));
  assert.ok(containsProfanity("@sshole"));
  assert.ok(containsProfanity("Connârd"));
});

test("normal and literary words are not flagged", () => {
  for (const text of [
    "Moby Dick",
    "Der Marsch durch die Wüste",
    "Klasse, Passage, Kassel, Assistent",
    "La traversée de la Méditerranée",
    "Troia e il mare",
    "They had to bite their lips",
    "Shitake? Nein: Shiitake-Pilze",
    "Die Flucht über die Berge in Afghanistan",
    "Io Capitano – Seydou e Moussa partono da Dakar"
  ]) {
    assert.deepEqual(findProfanity(text), [], text);
  }
});

test("masking replaces only the offensive words and counts them", () => {
  assert.deepEqual(maskProfanity("Ein Buch, scheisse gut, fuck!"), { text: "Ein Buch, *** gut, ***!", count: 2 });
  assert.deepEqual(maskProfanity(""), { text: "", count: 0 });
});
