import assert from "node:assert/strict";
import test from "node:test";
import { cropKey } from "../src/shared/crops.ts";
import { photoSize } from "../src/shared/photo.ts";

test("Today matches market aliases but keeps tender coconut distinct", () => {
  assert.equal(cropKey("gooseberry"), cropKey("Amla(Nelli Kai)"));
  assert.equal(cropKey("Indian Gooseberry"), cropKey(" Amla (Nelli  Kai) "));
  assert.equal(cropKey("Seed – cucumbers"), cropKey("Cucumbar(Kheera)"));
  assert.notEqual(cropKey("Coconut"), cropKey("Tender Coconut"));
});

test("phone photos preserve aspect ratio and small images are not enlarged", () => {
  assert.deepEqual(photoSize(8000, 6000), [1600, 1200]);
  assert.deepEqual(photoSize(6000, 8000), [1200, 1600]);
  assert.deepEqual(photoSize(640, 480), [640, 480]);
});
