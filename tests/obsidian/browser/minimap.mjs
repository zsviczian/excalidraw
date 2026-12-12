/** zsviczian -- PR #483: actual offline artifacts, trusted navigation and portals. */
import assert from "node:assert/strict";

export async function verifyMinimap(page) {
  await page.evaluate(() => {
    const lib = window.__testLibrary;
    window.__minimapMode = "full";
    window.__minimapDispose = lib.configureObsidianCommonHost({
      protocolVersion: lib.OBSIDIAN_COMMON_HOST_PROTOCOL_VERSION,
      getDeviceInfo: () => null,
      getDesktopUIMode: () => window.__minimapMode,
      getPreferredUIMode: () => window.__minimapMode,
      getCanvasLimits: () => ({ areaLimit: 16777216, widthHeightLimit: 32767 }),
      getHighlightColor: () => "#fff",
    });
  });
  const evidence = [];
  const root = page.locator("#root");
  const originalWidth = await root.evaluate((el) => el.style.width);
  try {
    for (const mode of ["full", "compact", "tray"]) {
      await page.evaluate((mode) => {
        window.__minimapMode = mode;
        window.__testAPI.setDesktopUIMode(mode);
        window.__testAPI.updateScene({
          appState: {
            zenModeEnabled: false,
            minimapEnabled: false,
            zoom: { value: 1 },
            scrollX: 0,
            scrollY: 0,
          },
          captureUpdate: "NEVER",
        });
      }, mode);
      const toggle = page.getByTestId("button-minimap");
      await toggle.click();
      await page.waitForFunction(() => {
        const canvas = document.querySelector(".minimap__canvas");
        return (
          canvas &&
          canvas.width > 0 &&
          canvas.height > 0 &&
          canvas
            .getContext("2d")
            .getImageData(0, 0, canvas.width, canvas.height)
            .data.some((value) => value !== 0)
        );
      });
      const geometry = await page.locator(".minimap").evaluate((map) => {
        const editor = document.querySelector("#root").getBoundingClientRect();
        const r = map.getBoundingClientRect();
        const hit = map.ownerDocument.elementFromPoint(
          r.x + r.width / 2,
          r.y + r.height / 2,
        );
        return {
          width: r.width,
          height: r.height,
          contained:
            r.left >= editor.left &&
            r.right <= editor.right &&
            r.top >= editor.top &&
            r.bottom <= editor.bottom,
          hit: map.contains(hit),
          sharedFooter: !!map.closest(".exc-region-bottom-left"),
        };
      });
      assert.ok(
        geometry.contained && geometry.hit,
        JSON.stringify({ mode, geometry }),
      );
      assert.equal(geometry.sharedFooter, true, mode);
      const center = () =>
        page.evaluate(() => {
          const s = window.__testAPI.getAppState();
          return {
            zoom: s.zoom.value,
            x: s.width / (2 * s.zoom.value) - s.scrollX,
            y: s.height / (2 * s.zoom.value) - s.scrollY,
          };
        });
      const before = await center();
      await page.locator(".minimap").hover();
      await page.mouse.wheel(0, -100);
      await page.waitForFunction(
        (zoom) => window.__testAPI.getAppState().zoom.value > zoom,
        before.zoom,
      );
      const after = await center();
      assert.ok(
        Math.abs(after.x - before.x) < 0.01 &&
          Math.abs(after.y - before.y) < 0.01,
        "Minimap wheel moved viewport center",
      );
      const wheelAnchor =
        mode === "full" ? await verifyWheelAnchor(page) : null;
      const scroll = await page.evaluate(() => ({
        x: window.__testAPI.getAppState().scrollX,
        y: window.__testAPI.getAppState().scrollY,
      }));
      await page.locator(".minimap").click({ position: { x: 15, y: 15 } });
      await page.waitForFunction((scroll) => {
        const s = window.__testAPI.getAppState();
        return s.scrollX !== scroll.x || s.scrollY !== scroll.y;
      }, scroll);
      await page.getByTestId("zoom-menu-trigger").click();
      const zoomStepInputs = mode === "full" ? await verifyZoomSteps(page) : [];
      const reset = page.getByTestId("zoom-menu-resetZoom");
      await reset.waitFor({ state: "visible" });
      await reset.click({ trial: true });
      assert.ok(
        await reset.evaluate(
          (button) =>
            button.ownerDocument
              .elementFromPoint(
                button.getBoundingClientRect().x + 10,
                button.getBoundingClientRect().y + 10,
              )
              ?.closest("button") === button,
        ),
        "Portaled zoom menu covered",
      );
      await reset.click();
      await page.waitForFunction(
        () => window.__testAPI.getAppState().zoom.value === 1,
      );
      await page.getByTestId("zoom-menu-trigger").click();
      await page.keyboard.press("Escape");
      await reset.waitFor({ state: "hidden" });
      await toggle.click();
      await page.locator(".minimap").waitFor({ state: "detached" });
      evidence.push({
        mode,
        ...geometry,
        painted: true,
        centeredWheel: true,
        wheelAnchor,
        zoomStepInputs,
        pan: true,
        reset: true,
        escape: true,
      });
    }
    // zsviczian -- PR #503: this artifact also runs without Obsidian's CSS
    // spacing tokens. The region must fill its host and fold as it shrinks.
    await page.evaluate(() => {
      window.__minimapMode = "full";
      window.__testAPI.setDesktopUIMode("full");
    });
    await page.waitForFunction(() => {
      const toolbar = document.querySelector(
        "#root .exc-region-top-center .App-toolbar-container",
      );
      const editor = toolbar?.closest(".excalidraw");
      if (!editor) {
        return false;
      }
      const toolbarBounds = toolbar.getBoundingClientRect();
      const editorBounds = editor.getBoundingClientRect();
      const toolbarCenter = toolbarBounds.x + toolbarBounds.width / 2;
      const editorCenter = editorBounds.x + editorBounds.width / 2;
      return Math.abs(toolbarCenter - editorCenter) < 2;
    });
    await root.evaluate((el) => {
      el.style.width = "400px";
    });
    const eraser = root.getByTestId("toolbar-eraser");
    await eraser.waitFor({ state: "detached" });
    await root.getByRole("button", { name: "More tools", exact: true }).click();
    await page.getByTestId("toolbar-eraser").click();
    await page.waitForFunction(
      () => window.__testAPI.getAppState().activeTool.type === "eraser",
    );
    evidence[0].centeredToolbar = true;
    evidence[0].foldedToolReachable = true;
  } finally {
    await root.evaluate((el, width) => {
      el.style.width = width;
    }, originalWidth);
    await page.evaluate(() => {
      window.__minimapMode = "full";
      window.__testAPI.setDesktopUIMode("full");
      window.__testAPI.setActiveTool({ type: "selection" });
      window.__testAPI.updateScene({
        appState: { minimapEnabled: false },
        captureUpdate: "NEVER",
      });
      window.__minimapDispose();
      delete window.__minimapDispose;
      delete window.__minimapMode;
    });
  }
  return evidence;
}

/** zsviczian -- Reproduce the stale cursor with trusted wheel input, plugin #3087. */
async function verifyWheelAnchor(page) {
  const cdp = await page.context().newCDPSession(page);
  const canvas = page.locator("canvas.excalidraw__canvas.interactive").first();
  const box = await canvas.boundingBox();
  const x = Math.round(box.x + box.width * 0.62);
  const y = Math.round(box.y + box.height * 0.57);
  await page.mouse.move(Math.round(box.x + box.width * 0.35), y);
  const readViewport = () =>
    page.evaluate(() => {
      const { zoom, scrollX, scrollY, offsetLeft, offsetTop } =
        window.__testAPI.getAppState();
      return { zoom: zoom.value, scrollX, scrollY, offsetLeft, offsetTop };
    });
  await page.evaluate(() => {
    window.__wheelAnchorEvents = [];
    window.__recordWheelAnchor = (event) =>
      window.__wheelAnchorEvents.push({
        type: event.type,
        trusted: event.isTrusted,
        x: event.clientX,
        y: event.clientY,
      });
    for (const type of ["pointermove", "wheel"]) {
      document.addEventListener(type, window.__recordWheelAnchor, true);
    }
  });
  try {
    const before = await readViewport();
    await cdp.send("Input.dispatchMouseEvent", {
      type: "mouseWheel",
      x,
      y,
      deltaX: 0,
      deltaY: -10,
      modifiers: 2,
    });
    await page.waitForFunction(
      (value) => window.__testAPI.getAppState().zoom.value > value,
      before.zoom,
    );
    const after = await readViewport();
    const sceneX = (x - before.offsetLeft) / before.zoom - before.scrollX;
    const sceneY = (y - before.offsetTop) / before.zoom - before.scrollY;
    const drift = Math.hypot(
      (sceneX + after.scrollX) * after.zoom + after.offsetLeft - x,
      (sceneY + after.scrollY) * after.zoom + after.offsetTop - y,
    );
    const events = await page.evaluate(() => window.__wheelAnchorEvents);
    assert.deepEqual(events, [{ type: "wheel", trusted: true, x, y }]);
    assert.ok(drift < 0.5, `Wheel anchor drifted ${drift} CSS pixels`);
    return { drift, events };
  } finally {
    await cdp.detach();
    await page.evaluate(() => {
      for (const type of ["pointermove", "wheel"]) {
        document.removeEventListener(type, window.__recordWheelAnchor, true);
      }
      delete window.__recordWheelAnchor;
      delete window.__wheelAnchorEvents;
    });
  }
}

/** zsviczian -- Trusted pen input must leave incremental zoom available, plugin #3086. */
async function verifyZoomSteps(page) {
  const cdp = await page.context().newCDPSession(page);
  await page.evaluate(() => {
    window.__zoomStepEvents = [];
    window.__recordZoomStep = (event) => {
      if (event.target.closest('[data-testid^="zoom-menu-zoom"]')) {
        window.__zoomStepEvents.push({
          trusted: event.isTrusted,
          type: event.pointerType,
        });
      }
    };
    document.addEventListener("pointerdown", window.__recordZoomStep, true);
  });
  try {
    const zoom = () =>
      page.evaluate(() => window.__testAPI.getAppState().zoom.value);
    const first = await zoom();
    const step = 0.05;
    for (const [action, steps] of [
      ["zoomIn", 1],
      ["zoomIn", 2],
      ["zoomIn", 3],
      ["zoomOut", 2],
      ["zoomOut", 1],
    ]) {
      const item = page.getByTestId(`zoom-menu-${action}`);
      await item.waitFor({ state: "visible" });
      const { x, y, width, height } = await item.boundingBox();
      for (const type of ["mousePressed", "mouseReleased"]) {
        await cdp.send("Input.dispatchMouseEvent", {
          type,
          button: "left",
          clickCount: 1,
          pointerType: "pen",
          x: x + width / 2,
          y: y + height / 2,
        });
      }
      await page.waitForFunction(
        (expected) =>
          Math.abs(window.__testAPI.getAppState().zoom.value - expected) <
          0.001,
        first + step * steps,
      );
      assert.equal(await item.isVisible(), true);
      const percentage = `${((await zoom()) * 100).toFixed(0)}%`;
      assert.equal(
        await page.getByTestId("zoom-menu-trigger").innerText(),
        percentage,
      );
    }
    const inputs = await page.evaluate(() => window.__zoomStepEvents);
    assert.deepEqual(
      inputs,
      Array.from({ length: 5 }, () => ({ trusted: true, type: "pen" })),
    );
    const increase = page.getByTestId("zoom-menu-zoomIn");
    await increase.focus();
    await page.keyboard.press("Enter");
    await page.waitForFunction(
      (expected) =>
        Math.abs(window.__testAPI.getAppState().zoom.value - expected) < 0.001,
      first + step * 2,
    );
    await page.keyboard.press("Enter");
    await page.waitForFunction(
      (expected) =>
        Math.abs(window.__testAPI.getAppState().zoom.value - expected) < 0.001,
      first + step * 3,
    );
    await page.getByTestId("zoom-menu-zoomOut").click();
    await page.waitForFunction(
      (expected) =>
        Math.abs(window.__testAPI.getAppState().zoom.value - expected) < 0.001,
      first + step * 2,
    );
    assert.equal(await increase.isVisible(), true);
    return [
      ...inputs,
      { type: "keyboard", count: 2 },
      { type: "mouse", count: 1 },
    ];
  } finally {
    await cdp.detach();
    await page.evaluate(() => {
      document.removeEventListener(
        "pointerdown",
        window.__recordZoomStep,
        true,
      );
      delete window.__recordZoomStep;
      delete window.__zoomStepEvents;
    });
  }
}
