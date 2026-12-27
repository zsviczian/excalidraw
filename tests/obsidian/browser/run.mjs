// zsviczian -- actual built artifacts, canvas decoding and owner-document checks, fork #477.
import assert from "node:assert/strict";
import { createServer } from "node:http";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { createHash } from "node:crypto";

import { build } from "esbuild";
import { chromium } from "playwright";

import { sourceIdentity } from "../provenance.mjs";

import { verifyTTDClose } from "./ttdClose.mjs";
import { verifyMinimap } from "./minimap.mjs";
import { verifyYouTubeFullscreen } from "./youtubeFullscreen.mjs";
import { verifyGeneratedIframe } from "./generatedIframe.mjs";
import { verifyTextEditing } from "./textEditing.mjs";
import { verifyWrapMerge } from "./wrapMerge.mjs";
import { verifyTextFocus } from "./textFocus.mjs";
import { verifyColorShortcuts } from "./colorShortcuts.mjs";
import { verifyFlowchartNavigation } from "./flowchartNavigation.mjs";
import { verifyClipboardPaste } from "./clipboardPaste.mjs";
import { verifyEditorLayouts } from "./editorLayouts.mjs";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "../../..");
const shortcutModifier = process.platform === "darwin" ? "Meta" : "Control";
const output = resolve(
  process.env.EXCALIDRAW_TEST_REPORT_DIR ||
    join(root, ".test-work/reports/browser"),
);
const artifactRoot = join(root, "packages/excalidraw/dist/obsidian");
mkdirSync(output, { recursive: true });
const tests = [];
const hashes = {};
const resources = new Map();
const layoutOnly = process.argv.includes("--layout-only");
const report = {
  source: sourceIdentity(root),
  schemaVersion: 2,
  suiteId: "fork-browser",
  status: "failed",
  cleanup: "not-started",
  tests,
  artifacts: hashes,
  toolchain: { node: process.version, platform: process.platform },
};
report.browserErrors = [];
let browser;
let server;
try {
  for (const mode of ["production", "development"]) {
    const jsName =
      mode === "production"
        ? "excalidraw.production.min.js"
        : "excalidraw.development.js";
    const cssName =
      mode === "production"
        ? "excalidraw.production.min.css"
        : "excalidraw.development.css";
    for (const name of [jsName, cssName]) {
      const bytes = readFileSync(join(artifactRoot, name));
      hashes[name] = createHash("sha256").update(bytes).digest("hex");
    }
    resources.set(`/${mode}.js`, {
      mime: "text/javascript",
      bytes: readFileSync(join(artifactRoot, jsName)),
    });
    resources.set(`/${mode}.css`, {
      mime: "text/css",
      bytes: readFileSync(join(artifactRoot, cssName)),
    });
    const bundle = await build({
      absWorkingDir: root,
      stdin: {
        resolveDir: root,
        contents: `import * as React from 'react';import * as ReactDOM from 'react-dom';import * as ReactDOMClient from 'react-dom/client';import * as JSX from 'react/jsx-runtime';import * as JSXDEV from 'react/jsx-dev-runtime';window.__testRuntime={React,ReactDOM:{...ReactDOM,...ReactDOMClient},JSX,JSXDEV};`,
      },
      bundle: true,
      write: false,
      platform: "browser",
      format: "iife",
      define: { "process.env.NODE_ENV": JSON.stringify(mode) },
      logLevel: "silent",
    });
    resources.set(`/${mode}-react.js`, {
      mime: "text/javascript",
      bytes: bundle.outputFiles[0].contents,
    });
  }
  resources.set("/", {
    mime: "text/html",
    bytes: Buffer.from(
      '<!doctype html><html><head><meta charset="utf-8"></head><body style="margin:0"><div id="root" style="width:900px;height:700px"></div></body></html>',
    ),
  });
  server = createServer((request, response) => {
    const resource = resources.get(request.url);
    if (!resource) {
      response.writeHead(404);
      response.end();
      return;
    }
    response.writeHead(200, { "Content-Type": resource.mime });
    response.end(resource.bytes);
  });
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  browser = await chromium.launch({ headless: true });
  report.browser = browser.version();
  for (const mode of ["production", "development"]) {
    const page = await browser.newPage({
      viewport: { width: 1200, height: 900 },
      deviceScaleFactor: 1,
    });
    const errors = [];
    const external = [];
    page.on("pageerror", (error) => {
      errors.push(String(error));
      report.browserErrors.push(String(error));
    });
    page.on("console", (message) => {
      if (message.type() === "error") {
        report.browserErrors.push(message.text());
      }
    });
    await page.route("**/*", (route) => {
      const url = new URL(route.request().url());
      if (
        ["data:", "blob:", "about:"].includes(url.protocol) ||
        url.hostname === "127.0.0.1"
      ) {
        return route.continue();
      }
      external.push(url.href);
      return route.abort();
    });
    await page.goto(`http://127.0.0.1:${server.address().port}/`);
    await page.addScriptTag({ url: `/${mode}-react.js` });
    await page.addStyleTag({ url: `/${mode}.css` });
    const payload = resources.get(`/${mode}.js`).bytes.toString();
    await page.evaluate((source) => {
      const { React, ReactDOM, JSX, JSXDEV } = window.__testRuntime;
      if (typeof ReactDOM.unstable_batchedUpdates !== "function") {
        throw Error(
          "private ReactDOM host is missing the official batching API",
        );
      }
      // zsviczian -- evaluate the exact built Obsidian payload with private React, as its consumer does.
      // eslint-disable-next-line no-new-func
      window.__testLibrary = new Function(
        "React",
        "ReactDOM",
        "ReactJSXRuntime",
        "ReactJSXDevRuntime",
        `${source};return ExcalidrawLib;`,
      )(React, ReactDOM, JSX, JSXDEV);
    }, payload);
    const run = async (
      name,
      execute,
      driver = false,
      featureIds = ["P01", "P03", "P09"],
    ) => {
      const testId = `fork-browser:${mode}:${name}`;
      try {
        const evidence = await (driver ? execute() : page.evaluate(execute));
        tests.push({
          testId,
          featureIds,
          status: "passed",
          evidence,
        });
      } catch (error) {
        tests.push({
          testId,
          status: "failed",
          reason: String(error.stack || error),
        });
        throw error;
      }
    };
    page.setDefaultTimeout(7500);
    await run(
      "editor-layouts-main-and-popout",
      () =>
        verifyEditorLayouts(page, (error) => report.browserErrors.push(error)),
      true,
      ["P03", "P07", "P09"],
    );
    page.setDefaultTimeout(30000);
    if (layoutOnly) {
      assert.deepEqual(
        external,
        [],
        "Layout matrix attempted external resources",
      );
      assert.deepEqual(
        report.browserErrors,
        [],
        "Layout matrix raised a browser error",
      );
      await page.close();
      continue;
    }
    await run("real-editor-roundtrip", async () => {
      const { React, ReactDOM } = window.__testRuntime;
      const lib = window.__testLibrary;
      const elements = lib.convertToExcalidrawElements([
        {
          type: "rectangle",
          x: 10,
          y: 20,
          width: 120,
          height: 80,
          backgroundColor: "#ff0000",
          fillStyle: "solid",
          roughness: 0,
          customData: { retained: true },
        },
      ]);
      const root = ReactDOM.createRoot(document.getElementById("root"));
      window.__testRoot = root;
      root.render(
        React.createElement(lib.Excalidraw, {
          ownerDocument: document,
          initialData: { elements },
          onExcalidrawAPI: (api) => {
            window.__testAPI = api;
          },
        }),
      );
      const end = Date.now() + 15000;
      while (!window.__testAPI || !document.querySelector("canvas.static")) {
        if (Date.now() > end) {
          throw Error("real editor did not mount");
        }
        await new Promise((r) => setTimeout(r, 25));
      }
      while (window.__testAPI.getAppState().isLoading) {
        if (Date.now() > end) {
          const state = window.__testAPI.getAppState();
          throw Error(
            `editor did not initialize: ${JSON.stringify({
              width: state.width,
              height: state.height,
              error: String(state.errorMessage),
              text: document.body.textContent.slice(-500),
            })}`,
          );
        }
        await new Promise((r) => setTimeout(r, 25));
      }
      const scene = window.__testAPI.getSceneElements();
      if (scene.length !== 1 || !scene[0].customData.retained) {
        throw Error("scene metadata lost");
      }
      const rect = document
        .querySelector("canvas.static")
        .getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) {
        throw Error("canvas not visible");
      }
      if (window.React || window.ReactDOM || window.h) {
        throw Error("private runtime or test hook leaked globally");
      }
      return { elements: scene.length, width: rect.width, height: rect.height };
    });
    await run(
      "trusted-pointer-and-undo",
      async () => {
        await page.evaluate(() => {
          window.__trustedPointers = [];
          window.__trustedListener = (event) => {
            if (event.target.matches("canvas.interactive")) {
              window.__trustedPointers.push({
                trusted: event.isTrusted,
                pointerType: event.pointerType,
              });
            }
          };
          document.addEventListener(
            "pointerdown",
            window.__trustedListener,
            true,
          );
        });
        try {
          await page.getByTestId("toolbar-rectangle").click();
          await page.waitForFunction(
            () =>
              window.__testAPI.getAppState().activeTool.type === "rectangle",
          );
          await page.mouse.move(500, 350);
          await page.mouse.down();
          await page.mouse.move(650, 450, { steps: 5 });
          await page.mouse.up();
          await page.waitForFunction(
            () => window.__testAPI.getSceneElements().length === 2,
          );
          const authored = await page.evaluate(() => ({
            elements: window.__testAPI
              .getSceneElements()
              .map((e) => ({ type: e.type, width: e.width, height: e.height })),
            pointers: window.__trustedPointers,
          }));
          assert.ok(
            authored.pointers.some(
              (event) => event.trusted && event.pointerType === "mouse",
            ),
            "No trusted canvas pointer event",
          );
          assert.ok(
            authored.elements.some(
              (element) =>
                element.type === "rectangle" &&
                element.width >= 140 &&
                element.height >= 90,
            ),
          );
          await page.keyboard.press(`${shortcutModifier}+z`);
          await page.waitForFunction(
            () => window.__testAPI.getSceneElements().length === 1,
          );
          assert.equal(
            await page.evaluate(
              () => window.__testAPI.getSceneElements()[0].customData?.retained,
            ),
            true,
          );
          return {
            assertions: [
              "real toolbar selects rectangle after its scheduled commit",
              "trusted pointer draws a shape",
              "keyboard undo preserves the original scene",
            ],
            ...authored,
          };
        } finally {
          await page.evaluate(() => {
            document.removeEventListener(
              "pointerdown",
              window.__trustedListener,
              true,
            );
            delete window.__trustedListener;
          });
        }
      },
      true,
    );
    await run(
      "offset-editor-pointer-trails",
      async () => {
        const trail = page.locator('.SVGLayer path[d]:not([d=""])');
        const sceneIds = () =>
          page.evaluate(() =>
            window.__testAPI.getSceneElements().map((element) => element.id),
          );
        const before = await sceneIds();
        await page.evaluate(() => {
          // A transformed pane becomes the fixed-position SVG's containing block.
          document.getElementById("root").style.transform =
            "translate(120px, 75px)";
          window.__testAPI.refresh();
        });
        try {
          for (const type of ["lasso", "laser"]) {
            await page.evaluate(
              (type) => window.__testAPI.setActiveTool({ type }),
              type,
            );
            await page.waitForFunction(
              (type) => window.__testAPI.getAppState().activeTool.type === type,
              type,
            );
            await page.mouse.move(520, 365);
            await page.mouse.down();
            try {
              await page.mouse.move(625, 365, { steps: 8 });
              await page.mouse.move(625, 445, { steps: 8 });
              await page.mouse.move(560, 445, { steps: 8 });
              await trail.waitFor({ state: "attached" });
              const bounds = await trail.evaluate((path) => {
                const { left, top } = path.getBoundingClientRect();
                return { left, top };
              });
              assert.ok(
                Math.abs(bounds.left - 520) <= 16 &&
                  Math.abs(bounds.top - 365) <= 16,
                `${type} trail is offset from the gesture: ${JSON.stringify(
                  bounds,
                )}`,
              );
            } finally {
              await page.mouse.up();
            }
            await trail.waitFor({ state: "detached" });
          }
          assert.deepEqual(await sceneIds(), before);
          return {
            assertions: [
              "lasso and laser follow the pointer in a transformed editor pane",
              "releasing the pointer clears each trail without creating scene elements",
            ],
          };
        } finally {
          await page.evaluate(() => {
            document.getElementById("root").style.removeProperty("transform");
            window.__testAPI.refresh();
            window.__testAPI.setActiveTool({ type: "selection" });
          });
        }
      },
      true,
      ["P07", "P09"],
    );
    await run(
      "scheduled-tools-still-author",
      async () => {
        const original = await page.evaluate(() =>
          window.__testAPI.getSceneElements(),
        );
        const authored = [];
        try {
          for (const type of [
            "rectangle",
            "diamond",
            "ellipse",
            "arrow",
            "line",
            "freedraw",
          ]) {
            await page.evaluate((type) => {
              const api = window.__testAPI;
              api.updateScene({
                elements: [],
                appState: { scrollX: 0, scrollY: 0, zoom: { value: 1 } },
                captureUpdate: "NEVER",
                forceFlushSync: true,
              });
              api.setActiveTool({ type });
            }, type);
            await page.waitForFunction(
              (type) => window.__testAPI.getAppState().activeTool.type === type,
              type,
            );
            await page.mouse.move(400, 300);
            await page.mouse.down();
            await page.mouse.move(560, 400, { steps: 12 });
            await page.mouse.up();
            await page.waitForFunction(
              (type) =>
                window.__testAPI
                  .getSceneElements()
                  .some((element) => element.type === type),
              type,
            );
            const result = await page.evaluate(() =>
              window.__testAPI.getSceneElements().map((element) => ({
                type: element.type,
                width: element.width,
                height: element.height,
              })),
            );
            assert.equal(
              result.length,
              1,
              `One gesture must create one ${type}`,
            );
            assert.ok(
              result[0].width >= 150 && result[0].height >= 90,
              `Authored geometry differs for ${type}`,
            );
            authored.push(result[0]);
          }
        } finally {
          await page.evaluate((elements) => {
            window.__testAPI.updateScene({
              elements,
              captureUpdate: "NEVER",
              forceFlushSync: true,
            });
            window.__testAPI.setActiveTool({ type: "selection" });
          }, original);
          await page.waitForFunction(
            () =>
              window.__testAPI.getAppState().activeTool.type === "selection",
          );
        }
        return {
          assertions: [
            "each fork-scheduled tool authors through trusted input",
            "one gesture creates exactly one correctly sized upstream element",
          ],
          authored,
        };
      },
      true,
    );
    await run(
      "selection-group-delete-history",
      async () => {
        const original = await page.evaluate(() => {
          const lib = window.__testLibrary;
          const api = window.__testAPI;
          const before = api.getSceneElements();
          const elements = lib.convertToExcalidrawElements([
            {
              type: "rectangle",
              x: 40,
              y: 40,
              width: 100,
              height: 60,
              customData: { owned: "first" },
            },
            {
              type: "ellipse",
              x: 240,
              y: 40,
              width: 100,
              height: 60,
              link: "[[Target]]",
              customData: { owned: "second" },
            },
          ]);
          window.__historyOriginal = before;
          api.updateScene({
            elements,
            captureUpdate: "IMMEDIATELY",
            forceFlushSync: true,
          });
          return elements.map((element) => element.id).sort();
        });
        // zsviczian -- clicking an already active Selection intentionally toggles Lasso.
        if (
          (await page.evaluate(
            () => window.__testAPI.getAppState().activeTool.type,
          )) !== "selection"
        ) {
          await page.getByTestId("toolbar-selection").click();
        }
        await page.waitForFunction(
          () => window.__testAPI.getAppState().activeTool.type === "selection",
        );
        // Use actual keyboard events on the editor. No upstream UI helpers,
        // window.h hooks, replacement history or synthetic timer advancement.
        await page
          .locator("canvas.interactive")
          .click({ position: { x: 700, y: 500 } });
        await page.keyboard.press(`${shortcutModifier}+a`);
        await page.waitForFunction(
          () =>
            Object.keys(window.__testAPI.getAppState().selectedElementIds)
              .length === 2,
        );
        await page.keyboard.press(`${shortcutModifier}+g`);
        await page.waitForFunction(() =>
          window.__testAPI
            .getSceneElements()
            .every((element) => element.groupIds.length === 1),
        );
        const grouped = await page.evaluate(() =>
          window.__testAPI
            .getSceneElements()
            .map((element) => element.groupIds[0]),
        );
        assert.equal(grouped[0], grouped[1], "Group membership differs");
        await page.keyboard.press("Delete");
        await page.waitForFunction(
          () => window.__testAPI.getSceneElements().length === 0,
        );
        await page.keyboard.press(`${shortcutModifier}+z`);
        await page.waitForFunction(
          () => window.__testAPI.getSceneElements().length === 2,
        );
        const restored = await page.evaluate(() =>
          window.__testAPI.getSceneElements().map((element) => ({
            id: element.id,
            data: element.customData,
            link: element.link,
            groups: element.groupIds,
          })),
        );
        assert.deepEqual(
          restored.map((element) => element.id).sort(),
          original,
        );
        assert.deepEqual(restored.map((element) => element.data.owned).sort(), [
          "first",
          "second",
        ]);
        assert.equal(
          restored.find((element) => element.data.owned === "second").link,
          "[[Target]]",
        );
        assert.ok(
          restored.every((element) => element.groups[0] === grouped[0]),
        );
        await page.keyboard.press(`${shortcutModifier}+Shift+z`);
        await page.waitForFunction(
          () => window.__testAPI.getSceneElements().length === 0,
        );
        await page.evaluate(() => {
          window.__testAPI.updateScene({
            elements: window.__historyOriginal,
            captureUpdate: "NEVER",
            forceFlushSync: true,
          });
          delete window.__historyOriginal;
        });
        return {
          assertions: [
            "trusted select-all and grouping",
            "delete/undo/redo retain IDs, groups, host links and metadata",
          ],
          ids: original,
        };
      },
      true,
    );
    await run(
      "library-search-and-portal-menu",
      async () => {
        await page.evaluate(async () => {
          const lib = window.__testLibrary;
          const api = window.__testAPI;
          const elements = lib.convertToExcalidrawElements([
            { type: "rectangle", x: 0, y: 0, width: 100, height: 60 },
          ]);
          await api.updateLibrary({
            libraryItems: ["wall", "door"].map((name) => ({
              id: name,
              name,
              status: "unpublished",
              created: 1,
              elements,
            })),
          });
          api.toggleSidebar({ name: "default", tab: "library" });
        });
        const search = page.locator(
          ".library-menu-items-container__search input",
        );
        await search.waitFor({ state: "visible" });
        await search.fill("wall");
        await page.keyboard.press("Escape");
        await page.waitForFunction(
          () =>
            document.querySelector(
              ".library-menu-items-container__search input",
            )?.value === "",
        );
        assert.equal(
          await page.evaluate(
            () => window.__testAPI.getAppState().openSidebar?.tab,
          ),
          "library",
        );
        // The dropdown belongs to the owning document's portal, so query the
        // actual page rather than assuming it is a descendant of the sidebar.
        await page
          .locator(
            ".library-menu-dropdown-container--in-heading [data-testid='dropdown-menu-button']",
          )
          .click();
        await page
          .getByTestId("lib-dropdown--load")
          .waitFor({ state: "visible" });
        await page.keyboard.press("Escape");
        await page.evaluate(() =>
          window.__testAPI.toggleSidebar({
            name: "default",
            tab: "library",
            force: false,
          }),
        );
        assert.equal(
          await page.evaluate(() => window.__testAPI.getSceneElements().length),
          1,
        );
        return {
          assertions: [
            "trusted Escape clears library search and retains sidebar",
            "load control is visible through its real portal",
            "library changes do not modify scene",
          ],
        };
      },
      true,
    );
    await run("decoded-png-and-svg", async () => {
      const lib = window.__testLibrary;
      const api = window.__testAPI;
      const elements = api.getSceneElements();
      const appState = {
        ...api.getAppState(),
        exportBackground: false,
        exportWithDarkMode: false,
        exportPadding: 0,
      };
      const svg = await lib.exportToSvg({
        elements,
        appState,
        files: {},
        exportPadding: 0,
      });
      if (
        svg.namespaceURI !== "http://www.w3.org/2000/svg" ||
        !svg.querySelector("path,rect")
      ) {
        throw Error("invalid exported SVG");
      }
      const blob = await lib.exportToBlob({
        elements,
        appState,
        files: {},
        mimeType: "image/png",
        exportPadding: 0,
      });
      const decoded = await createImageBitmap(blob);
      const canvas = document.createElement("canvas");
      canvas.width = decoded.width;
      canvas.height = decoded.height;
      const context = canvas.getContext("2d");
      context.drawImage(decoded, 0, 0);
      const pixel = [
        ...context.getImageData(
          Math.floor(decoded.width / 2),
          Math.floor(decoded.height / 2),
          1,
          1,
        ).data,
      ];
      if (
        decoded.width < 100 ||
        decoded.height < 60 ||
        pixel[0] < 180 ||
        pixel[1] > 80 ||
        pixel[3] < 200
      ) {
        throw Error(`PNG did not decode to expected red shape: ${pixel}`);
      }
      decoded.close();
      return {
        svgWidth: svg.getAttribute("width"),
        width: canvas.width,
        height: canvas.height,
        pixel,
      };
    });
    // zsviczian -- #519. Exercise the flat call used by the plugin and EA.
    await run("tiled-legacy-png", async () => {
      const lib = window.__testLibrary;
      const elements = lib.convertToExcalidrawElements([
        {
          type: "rectangle",
          x: 0,
          y: 0,
          width: 4100,
          height: 130,
          fillStyle: "solid",
          backgroundColor: "#c92a2a",
          strokeColor: "transparent",
          roughness: 0,
        },
      ]);
      // A correctly sized PNG alone could also come from a full-size canvas.
      const prototype = HTMLCanvasElement.prototype;
      const width = Object.getOwnPropertyDescriptor(prototype, "width");
      let widest = 0;
      let blob;
      try {
        Object.defineProperty(prototype, "width", {
          ...width,
          set(value) {
            widest = Math.max(widest, value);
            width.set.call(this, value);
          },
        });
        blob = await lib.exportToBlob({
          elements,
          files: {},
          appState: { exportBackground: false, exportEmbedScene: true },
          exportPadding: 0,
          getDimensions: (w, h) => ({
            width: w * 2 + 20.8,
            height: h * 2 + 0.8,
            scale: 2,
          }),
        });
      } finally {
        Object.defineProperty(prototype, "width", width);
      }
      if (!widest || widest > 4096) {
        throw Error(`Unexpected export canvas width: ${widest}`);
      }
      const restored = await lib.loadFromBlob(blob, null, null);
      if (restored.elements[0]?.id !== elements[0].id) {
        throw Error("Tiled PNG lost its editable drawing");
      }
      const bitmap = await createImageBitmap(blob);
      try {
        if (bitmap.width !== 8220 || bitmap.height !== 260) {
          throw Error("Legacy viewport was rounded or rescaled");
        }
        const canvas = document.createElement("canvas");
        canvas.width = canvas.height = 1;
        const ctx = canvas.getContext("2d");
        // Sample both sides of tile and scanline band boundaries.
        for (const x of [4063, 4064, 8127, 8128, 8210]) {
          for (const y of [126, 127, 253, 254]) {
            ctx.clearRect(0, 0, 1, 1);
            ctx.drawImage(bitmap, x, y, 1, 1, 0, 0, 1, 1);
            const [r, g, , a] = ctx.getImageData(0, 0, 1, 1).data;
            if (x > 8200 ? a !== 0 : r < 180 || g > 80 || a !== 255) {
              throw Error(`Unexpected PNG pixel at ${x},${y}`);
            }
          }
        }
        return { width: bitmap.width, height: bitmap.height, widest };
      } finally {
        bitmap.close();
      }
    });
    // zsviczian -- PR #506 protects saved pen fill styles through both export renderers.
    await run("extended-pen-fills", async () => {
      const lib = window.__testLibrary;
      const appState = {
        ...window.__testAPI.getAppState(),
        exportBackground: false,
        exportWithDarkMode: false,
      };
      const [rectangle] = lib.convertToExcalidrawElements([
        {
          type: "rectangle",
          x: 0,
          y: 0,
          width: 84,
          height: 64,
          backgroundColor: "#c92a2a",
          strokeColor: "transparent",
          seed: 7,
        },
      ]);
      const paths = new Set();
      const evidence = [];
      for (const fillStyle of ["hachure", "dots", "dashed", "zigzag-line"]) {
        const saved = lib.serializeAsJSON(
          [{ ...rectangle, fillStyle }],
          appState,
          {},
          "local",
        );
        const elements = lib.restoreElements(JSON.parse(saved).elements, null);
        if (elements[0]?.fillStyle !== fillStyle) {
          throw Error(`Restoring a drawing changed its ${fillStyle} fill`);
        }
        const options = { elements, appState, files: {}, exportPadding: 0 };
        const svg = await lib.exportToSvg(options);
        const path = svg
          .querySelector('path[stroke="#c92a2a"]')
          ?.getAttribute("d");
        if (!path || paths.has(path)) {
          throw Error(`SVG lost the distinct ${fillStyle} pattern`);
        }
        paths.add(path);
        const blob = await lib.exportToBlob({
          ...options,
          mimeType: "image/png",
        });
        const image = await createImageBitmap(blob);
        const canvas = new OffscreenCanvas(image.width, image.height);
        const context = canvas.getContext("2d");
        context.drawImage(image, 0, 0);
        image.close();
        const { data } = context.getImageData(
          0,
          0,
          canvas.width,
          canvas.height,
        );
        let colored = 0;
        let clear = 0;
        for (let index = 0; index < data.length; index += 4) {
          if (data[index + 3] > 128 && data[index] > data[index + 1] + 100) {
            colored++;
          }
          if (data[index + 3] === 0) {
            clear++;
          }
        }
        if (!colored || !clear) {
          throw Error(
            `PNG lost the foreground or gaps of the ${fillStyle} pattern`,
          );
        }
        evidence.push({ fillStyle, colored, clear });
      }
      return evidence;
    });
    await run("font-subset-cold-warm", async () => {
      // zsviczian -- use a single-face font so full/subset sizes are comparable.
      const lib = window.__testLibrary;
      const elements = lib.convertToExcalidrawElements([
        { type: "text", text: "ABC", x: 0, y: 0, fontFamily: 1, fontSize: 28 },
      ]);
      await lib.loadSceneFonts(elements);
      const faces = lib.Fonts.registered.get(1).fontFaces;
      if (faces.length !== 1 || typeof faces[0].urls[0] !== "string") {
        throw Error("Virgil subset fixture must have one embedded font face");
      }
      const fullBytes = atob(faces[0].urls[0].split(",")[1]).length;
      const fontPayloads = (node) =>
        [
          ...node.outerHTML.matchAll(
            /data:font\/woff2;base64,([A-Za-z0-9+/=]+)/g,
          ),
        ].map((match) => match[1]);
      const options = {
        elements,
        files: {},
        appState: { exportBackground: false },
        exportPadding: 0,
      };
      const coldStart = performance.now();
      const first = fontPayloads(await lib.exportToSvg(options));
      const firstExportMs = performance.now() - coldStart;
      if (first.length !== 1 || atob(first[0]).length >= fullBytes) {
        throw Error(
          `Expected one smaller Virgil subset: ${first.map(
            (font) => atob(font).length,
          )} / ${fullBytes}`,
        );
      }
      const binary = Uint8Array.from(atob(first[0]), (char) =>
        char.charCodeAt(0),
      );
      if (String.fromCharCode(...binary.subarray(0, 4)) !== "wOF2") {
        throw Error("SVG font subset is not WOFF2");
      }
      await new FontFace("SubsetValidation", binary.buffer).load();
      const warmStart = performance.now();
      const second = fontPayloads(await lib.exportToSvg(options));
      const warmExportMs = performance.now() - warmStart;
      if (JSON.stringify(first) !== JSON.stringify(second)) {
        throw Error("Warm WASM export changed font subset bytes");
      }
      return {
        assertions: [
          "real glyph subsetting",
          "browser-decodable WOFF2",
          "identical cold/warm output",
        ],
        fullBytes,
        subsetBytes: binary.length,
        firstExportMs,
        warmExportMs,
      };
    });
    await run("offline-font-and-unicode-export", async () => {
      const lib = window.__testLibrary;
      const elements = lib.convertToExcalidrawElements([
        {
          type: "text",
          text: "Árvíztűrő offline",
          x: 0,
          y: 0,
          fontFamily: 5,
          fontSize: 28,
        },
      ]);
      await lib.loadSceneFonts(elements);
      const loaded = [...document.fonts].filter(
        (face) =>
          face.family.includes("Excalifont") && face.status === "loaded",
      );
      if (
        !loaded.length ||
        !document.fonts.check('28px "Excalifont"', elements[0].text)
      ) {
        throw Error("actual built-in font did not load offline");
      }
      const svg = await lib.exportToSvg({
        elements,
        files: {},
        appState: { exportBackground: false },
        exportPadding: 0,
      });
      if (
        !svg.textContent.includes("Árvíztűrő") ||
        !svg.outerHTML.includes("data:font/")
      ) {
        throw Error("SVG lost Unicode text or its embedded font");
      }
      const blob = await lib.exportToBlob({
        elements,
        files: {},
        appState: { exportBackground: false, exportWithDarkMode: false },
        mimeType: "image/png",
        exportPadding: 0,
      });
      const image = await createImageBitmap(blob);
      const canvas = document.createElement("canvas");
      canvas.width = image.width;
      canvas.height = image.height;
      const context = canvas.getContext("2d");
      context.drawImage(image, 0, 0);
      image.close();
      const pixels = context.getImageData(
        0,
        0,
        canvas.width,
        canvas.height,
      ).data;
      let painted = 0;
      for (let i = 3; i < pixels.length; i += 4) {
        if (pixels[i] > 0) {
          painted++;
        }
      }
      if (painted < 50) {
        throw Error("Unicode text export is blank");
      }
      return {
        assertions: [
          "actual Excalifont face loaded",
          "Unicode source preserved",
          "font embedded into SVG",
          "PNG text paints nonempty pixels",
        ],
        fontFaces: loaded.length,
        width: canvas.width,
        height: canvas.height,
        painted,
      };
    });
    await run("two-owning-documents", async () => {
      const { React, ReactDOM } = window.__testRuntime;
      const lib = window.__testLibrary;
      const iframe = document.createElement("iframe");
      iframe.style.width = "500px";
      iframe.style.height = "400px";
      document.body.append(iframe);
      const doc = iframe.contentDocument;
      doc.body.innerHTML =
        '<div id="second" style="width:480px;height:360px"></div>';
      const root = ReactDOM.createRoot(doc.getElementById("second"));
      let api;
      const elements = lib.convertToExcalidrawElements([
        { type: "text", text: "Second Álfa", x: 0, y: 0, fontFamily: 5 },
      ]);
      root.render(
        React.createElement(lib.Excalidraw, {
          ownerDocument: doc,
          onExcalidrawAPI: (value) => {
            api = value;
          },
          initialData: { elements },
        }),
      );
      const end = Date.now() + 15000;
      while (!api || !doc.querySelector("canvas.static")) {
        if (Date.now() > end) {
          throw Error("second document editor missing");
        }
        await new Promise((r) => setTimeout(r, 25));
      }
      if (
        doc.querySelector("canvas.static").ownerDocument !== doc ||
        api === window.__testAPI
      ) {
        throw Error("editor ownership leaked");
      }
      while (
        api.getAppState().isLoading ||
        ![...doc.fonts].some(
          (face) =>
            face.family.includes("Excalifont") && face.status === "loaded",
        )
      ) {
        if (Date.now() > end) {
          throw Error("owning-document font did not load");
        }
        await new Promise((r) => setTimeout(r, 25));
      }
      if (
        window.__testAPI.getSceneElements()[0].type !== "rectangle" ||
        api.getSceneElements()[0].text !== "Second Álfa"
      ) {
        throw Error("cross-editor scene contamination");
      }
      root.unmount();
      iframe.remove();
      if (window.__testAPI.getSceneElements().length !== 1) {
        throw Error("surviving editor changed");
      }
      return { owningDocument: true, survivingElements: 1 };
    });
    await run(
      "color-shortcuts-owning-document",
      () => verifyColorShortcuts(page, shortcutModifier),
      true,
    );
    await run(
      "flowchart-alt-navigation",
      () => verifyFlowchartNavigation(page),
      true,
      ["P07"],
    );
    await run(
      "clipboard-paste-markdown-and-split",
      () => verifyClipboardPaste(page, shortcutModifier),
      true,
    );
    await run("ttd-close-button", () => verifyTTDClose(page), true);
    await run("minimap-zoom-layouts", () => verifyMinimap(page), true);
    await run(
      "caret-zoom-text-placement",
      () => verifyTextEditing(page, shortcutModifier),
      true,
    );
    await run(
      "text-focus-markdown-teardown",
      () => verifyTextFocus(page, shortcutModifier),
      true,
    );
    await run(
      "wrap-links-frames-history",
      () => verifyWrapMerge(page, shortcutModifier),
      true,
    );
    await run("youtube-fullscreen", () => verifyYouTubeFullscreen(page), true);
    await run("generated-iframe-and-host-embeds", () => verifyGeneratedIframe(page), true);
    await run("resize-dropped-images", async () => {
      // Exercise the real dynamic Pica and image-blob-reduce imports. Failed
      // resizes can silently fall back to inserting the original image.
      const { React } = window.__testRuntime;
      let editor;
      window.__testRoot.render(
        React.createElement(window.__testLibrary.Excalidraw, {
          key: "image-resize",
          ownerDocument: document,
          imageOptions: { maxWidthOrHeight: 64 },
          onExcalidrawAPI: (api) => {
            editor = api;
          },
        }),
      );
      const deadline = Date.now() + 15000;
      const waitFor = async (ready) => {
        while (!ready()) {
          if (Date.now() > deadline) {
            throw Error("Image resize did not complete");
          }
          await new Promise((resolve) => setTimeout(resolve, 25));
        }
      };
      await waitFor(() => editor && !editor.getAppState().isLoading);
      const dataTransfer = new DataTransfer();
      const source = new OffscreenCanvas(256, 128);
      const ctx = source.getContext("2d");
      ctx.fillStyle = "#ff0000";
      ctx.fillRect(0, 0, 128, 128);
      for (const type of ["image/png", "image/jpeg"]) {
        const blob = await source.convertToBlob({ type });
        dataTransfer.items.add(
          new File([blob], `test.${type.slice(6)}`, { type }),
        );
      }
      const canvas = document.querySelector("canvas.interactive");
      canvas.dispatchEvent(
        new DragEvent("drop", {
          bubbles: true,
          clientX: 200,
          clientY: 200,
          dataTransfer,
        }),
      );
      await waitFor(() => Object.keys(editor.getFiles()).length === 2);
      const images = Object.values(editor.getFiles());
      for (const { dataURL, mimeType } of images) {
        const image = new Image();
        image.src = dataURL;
        await image.decode();
        if (image.width !== 64 || image.height !== 32) {
          throw Error(`Invalid resized dimensions for ${mimeType}`);
        }
        ctx.clearRect(0, 0, 256, 128);
        ctx.drawImage(image, 0, 0);
        const alpha = ctx.getImageData(52, 16, 1, 1).data[3];
        if (
          ctx.getImageData(10, 16, 1, 1).data[0] < 225 ||
          alpha !== (mimeType === "image/png" ? 0 : 255)
        ) {
          throw Error(`Resized ${mimeType} lost color or transparency`);
        }
      }
      return {
        formats: images.map((image) => image.mimeType),
        width: 64,
        height: 32,
      };
    });
    await run(
      "unicode-locale-labels",
      async () => {
        const languages = [
          ["ja-JP", "四角"],
          ["zh-CN", "矩形"],
          ["ru-RU", "Прямоугольник"],
          ["ar-SA", "مستطيل"],
        ];
        const setLanguage = async (langCode, expected) => {
          await page.evaluate((langCode) => {
            const { React } = window.__testRuntime;
            window.__testRoot.render(
              React.createElement(window.__testLibrary.Excalidraw, {
                key: `locale-${langCode}`,
                ownerDocument: document,
                langCode,
                onExcalidrawAPI: (api) => {
                  window.__testAPI = api;
                },
              }),
            );
          }, langCode);
          await page.waitForFunction(
            (expected) =>
              document
                .querySelector('[data-testid="toolbar-rectangle"]')
                ?.getAttribute("aria-label") === expected,
            expected,
          );
          assert.equal(
            await page
              .locator('[data-testid="toolbar-rectangle"]')
              .getAttribute("aria-label"),
            expected,
          );
        };
        try {
          for (const [langCode, expected] of languages) {
            await setLanguage(langCode, expected);
          }
          return {
            languages: languages.map(([code]) => code),
            unicodeStringsPreserved: true,
            offline: true,
          };
        } finally {
          await setLanguage("en", "Rectangle");
        }
      },
      true,
    );
    await page.screenshot({ path: join(output, `${mode}-editor.png`) });
    await page.evaluate(() => {
      window.__testRoot.unmount();
    });
    assert.deepEqual(
      external,
      [],
      "Offline artifact attempted external resources",
    );
    assert.deepEqual(errors, [], "Built artifact raised a browser error");
    assert.deepEqual(
      report.browserErrors,
      [],
      "Built artifact logged a console error",
    );
    tests.push({
      testId: `fork-browser:${mode}:offline-cleanup`,
      featureIds: ["P11"],
      status: "passed",
      assertions: [
        "no external resources",
        "no page errors",
        "both roots unmounted",
      ],
    });
    await page.close();
  }
  report.status = "passed";
} catch (error) {
  report.error = String(error.stack || error);
} finally {
  try {
    if (browser) {
      await browser.close();
    }
    if (server) {
      await new Promise((resolve, reject) =>
        server.close((error) => (error ? reject(error) : resolve())),
      );
    }
    report.cleanup = "passed";
  } catch (error) {
    report.cleanup = "failed";
    report.status = "failed";
    report.cleanupError = String(error);
  }
  writeFileSync(
    join(output, "report.json"),
    `${JSON.stringify(report, null, 2)}\n`,
  );
}
process.stdout.write(
  `${report.suiteId}: ${report.status}; ${join(output, "report.json")}\n`,
);
if (report.error) {
  process.stderr.write(`${report.error}\n`);
}
if (report.status !== "passed") {
  process.exitCode = 1;
}
