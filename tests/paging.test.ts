import assert from "node:assert/strict";
import test from "node:test";
import { pagesFor, pageWindow } from "../lib/paging.ts";

test("page buttons never pass seven and always reach both ends", () => {
  assert.deepEqual(pageWindow(1, 4), [1, 2, 3, 4]);
  assert.deepEqual(pageWindow(4, 68), [1, 2, 3, 4, 5, null, 68]);
  assert.deepEqual(pageWindow(5, 68), [1, null, 4, 5, 6, null, 68]);
  assert.deepEqual(pageWindow(65, 68), [1, null, 64, 65, 66, 67, 68]);
  for (let page = 1; page <= 68; page += 1) {
    const shown = pageWindow(page, 68);
    assert.ok(shown.length === 7 && shown.includes(page) && shown[0] === 1 && shown.at(-1) === 68);
  }
});

test("an empty list still has one page", () => {
  assert.deepEqual([0, 20, 21].map(pagesFor), [1, 1, 2]);
});
