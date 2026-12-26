/**
 * zsviczian -- verify the production CJK descriptor transformation without
 * fetching font data. See dev-docs/Obsidian/runtime-compaction.md.
 */
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { runInNewContext } from "node:vm";

import ts from "typescript";
import { expect, it } from "vitest";

import { packXiaolaiRanges } from "../../../scripts/packXiaolaiRanges.cjs";

function descriptors(source: string) {
  const { outputText } = ts.transpileModule(source, {
    compilerOptions: {
      module: ts.ModuleKind.CommonJS,
      target: ts.ScriptTarget.ES2020,
    },
  });
  const exports = {} as { XiaolaiFontFaces: unknown[] };
  runInNewContext(outputText, {
    exports,
    require: (path: string) => ({ default: path }),
  });
  return exports.XiaolaiFontFaces;
}

it("keeps every lazy Xiaolai filename, position and CSS unicode range", () => {
  const source = readFileSync(
    resolve(
      import.meta.dirname,
      "../../../packages/excalidraw/fonts/Xiaolai/index.ts",
    ),
    "utf8",
  );
  const packed = packXiaolaiRanges(source);
  const original = descriptors(source);
  expect(original).toHaveLength(209);
  expect(descriptors(packed)).toEqual(original);
  expect(Buffer.byteLength(packed)).toBeLessThan(Buffer.byteLength(source));
});

it("rejects malformed or changed Xiaolai descriptors at build time", () => {
  for (const field of ["'U+12'", '"U+f-1"', '"U+110000"', '"U+12, U+22"']) {
    expect(() => packXiaolaiRanges(`unicodeRange: ${field}`)).toThrow();
  }
});
