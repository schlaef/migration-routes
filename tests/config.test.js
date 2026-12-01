import test from "node:test";
import assert from "node:assert/strict";
import { DEFAULT_CONFIG, parseUrlParams, getConfig, clearSavedConfig } from "../src/config.js";

test("DEFAULT_CONFIG has required non-static properties", () => {
  assert.equal(typeof DEFAULT_CONFIG.webmapId, "string");
  assert.equal(typeof DEFAULT_CONFIG.bufferDistance, "number");
  assert.equal(typeof DEFAULT_CONFIG.bufferUnit, "string");
  assert.equal(typeof DEFAULT_CONFIG.obstacleLayerTitle, "string");
  assert.equal(DEFAULT_CONFIG.obstacleLayerTitle, "Routenschwierigkeiten");
  assert.equal(DEFAULT_CONFIG.bufferDistance > 0, true);
  assert.equal(typeof DEFAULT_CONFIG.weightField, "string");
  assert.equal(typeof DEFAULT_CONFIG.descriptionField, "string");
});

test("parseUrlParams parses valid query parameters", () => {
  const query = "?webmap=custom-webmap-123&buffer=50&unit=miles&layer=my-obstacles&weightField=severity&descField=info";
  const parsed = parseUrlParams(query);

  assert.equal(parsed.webmapId, "custom-webmap-123");
  assert.equal(parsed.bufferDistance, 50);
  assert.equal(parsed.bufferUnit, "miles");
  assert.equal(parsed.obstacleLayerTitle, "my-obstacles");
  assert.equal(parsed.weightField, "severity");
  assert.equal(parsed.descriptionField, "info");
});

test("parseUrlParams ignores invalid buffer distances or units", () => {
  const query = "?buffer=-10&unit=lightyears";
  const parsed = parseUrlParams(query);

  assert.equal(parsed.bufferDistance, undefined);
  assert.equal(parsed.bufferUnit, undefined);
});

test("getConfig merges defaults with query parameters", () => {
  const query = "?buffer=45&unit=kilometers&webmap=abc987";
  const config = getConfig(query);

  assert.equal(config.webmapId, "abc987");
  assert.equal(config.bufferDistance, 45);
  assert.equal(config.bufferUnit, "kilometers");
  assert.equal(config.obstacleLayerTitle, "Routenschwierigkeiten");
});

test("settings saved by the former settings dialog are removed and ignored", () => {
  const data = new Map([["migration_routes_analyzer_config", JSON.stringify({ bufferDistance: 99 })]]);
  const storage = { removeItem: (key) => data.delete(key) };
  clearSavedConfig(storage);
  assert.equal(data.size, 0);
  assert.doesNotThrow(() => clearSavedConfig({ removeItem: () => { throw new Error("blocked"); } }));
  assert.equal(getConfig("?lang=de").bufferDistance, DEFAULT_CONFIG.bufferDistance);
});

test("work list parameters: mode and builder", async () => {
  const { parseUrlParams, getConfig } = await import("../src/config.js");
  assert.equal(getConfig("?lang=de").workListMode, "ergaenzen");
  assert.equal(parseUrlParams("?werkliste-modus=ersetzen").workListMode, "ersetzen");
  assert.equal(parseUrlParams("?werkliste-modus=Ergänzen").workListMode, "ergaenzen");
  assert.equal(parseUrlParams("?werkliste-modus=x").workListMode, undefined);
  assert.equal(parseUrlParams("?werkliste-erstellen").workListBuilder, true);
  assert.equal(getConfig("?lang=de").workListBuilder, false);
});
