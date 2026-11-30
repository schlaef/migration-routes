import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { STEPS, getCurrentStep } from "../src/progress-steps.js";

test("the current step follows the app state", () => {
  assert.equal(getCurrentStep({ startingPointChosen: false, routeCount: 0, hasAnalysis: false }), "start");
  assert.equal(getCurrentStep({ startingPointChosen: true, routeCount: 0, hasAnalysis: false }), "draw");
  assert.equal(getCurrentStep({ startingPointChosen: false, routeCount: 1, hasAnalysis: false }), "analyze", "drawing without a starting point skips step 1");
  assert.equal(getCurrentStep({ startingPointChosen: true, routeCount: 2, hasAnalysis: true }), "evaluate");
});

test("every step has a title and a hint in all languages", () => {
  for (const lang of ["de", "fr", "it", "en"]) {
    const locale = JSON.parse(readFileSync(new URL(`../src/locales/${lang}/translation.json`, import.meta.url), "utf8"));
    assert.ok(locale.steps.label, `${lang}: steps.label`);
    for (const step of STEPS) assert.ok(locale.steps[step].title && locale.steps[step].hint, `${lang}: ${step}`);
    assert.ok(locale.routeHelp.stageLabel.includes("{{stage}}") && locale.routeHelp.stageNames["1"] && locale.routeHelp.stageNames["2"]);
  }
});
