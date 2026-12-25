// zsviczian -- exercise Tray and the upstream layouts through the real Obsidian artifact.
import assert from "node:assert/strict";

const layouts = [
  { mode: "tray", formFactor: "desktop", width: 950 },
  { mode: "tray", formFactor: "desktop", width: 950, leftHanded: true },
  { mode: "full", formFactor: "desktop", width: 950 },
  { mode: "compact", formFactor: "tablet", width: 760 },
  { mode: "mobile", formFactor: "phone", width: 392 },
];

async function mount(page, configuration) {
  await page.evaluate(
    ({ mode, formFactor, width, theme, accent, popout, leftHanded }) => {
      const { __testRuntime: runtime, __testLibrary: lib } = popout
        ? window.opener
        : window;
      const { React, ReactDOM } = runtime;
      const host = document.createElement("div");
      host.classList.toggle("excalidraw-left-handed", !!leftHanded);
      host.style.cssText = `width:${width}px;height:710px`;
      document.body.append(host);
      const root = ReactDOM.createRoot(host);
      let preferredMode = mode;
      const dispose = lib.configureObsidianCommonHost({
        protocolVersion: lib.OBSIDIAN_COMMON_HOST_PROTOCOL_VERSION,
        getDeviceInfo: () => null,
        getDesktopUIMode: () => preferredMode,
        getPreferredUIMode: () => preferredMode,
        getCanvasLimits: () => ({
          areaLimit: 16777216,
          widthHeightLimit: 32767,
        }),
        getHighlightColor: () => accent,
      });
      const elements = lib.convertToExcalidrawElements([
        {
          type: "rectangle",
          x: 65,
          y: 145,
          width: 100,
          height: 72,
          strokeColor: "#e03131",
        },
        { type: "text", x: 85, y: 245, text: "Layout search needle" },
      ]);
      const probe = {
        root,
        host,
        dispose,
        id: elements[0].id,
        hits: 0,
        setMode: (nextMode) => {
          preferredMode = nextMode;
          probe.api.setDesktopUIMode(nextMode);
        },
      };
      window.__layoutProbe = probe;
      root.render(
        React.createElement(
          lib.Excalidraw,
          {
            ownerDocument: document,
            handleKeyboardGlobally: true,
            theme,
            UIOptions: {
              getFormFactor: () => formFactor,
              dockedSidebarBreakpoint: 700,
            },
            initialData: {
              elements,
              appState: { defaultSidebarDockedPreference: theme === "dark" },
            },
            onExcalidrawAPI: (api) => {
              probe.api = api;
            },
            onContextMenu: () =>
              Array.from({ length: 8 }, (_, index) =>
                React.createElement(
                  "li",
                  { key: index },
                  React.createElement(
                    "button",
                    { className: "context-menu-item" },
                    `Host context action ${index + 1}`,
                  ),
                ),
              ),
            renderTopRightUI: () =>
              React.createElement(
                "label",
                {
                  className: "ToolIcon ToolIcon_size_medium",
                  "aria-label": "Host layout action",
                  role: "button",
                  onClick: () => {
                    probe.hits++;
                  },
                },
                React.createElement(
                  "span",
                  { className: "ToolIcon__icon" },
                  "+",
                ),
              ),
          },
          React.createElement(lib.DefaultSidebar.Trigger, {
            title: "Test layout Library",
            tab: "library",
          }),
        ),
      );
    },
    configuration,
  );
  await page.waitForFunction(({ formFactor }) => {
    const api = window.__layoutProbe?.api;
    return (
      api?.getEditorInterface().formFactor === formFactor &&
      !api.getAppState().isLoading
    );
  }, configuration);
  await page.evaluate(async (accent) => {
    const { api } = window.__layoutProbe;
    const elements = api.getSceneElements().slice(0, 1);
    await api.updateLibrary({
      libraryItems: ["wall", "door"].map((name) => ({
        id: name,
        name,
        status: "unpublished",
        created: 1,
        elements,
      })),
    });
    api.updateScene({
      appState: { dynamicStyle: { "--color-primary": accent } },
    });
  }, configuration.accent);
}

async function verifyNarrowPane(page, wideWidth) {
  const foldingPriority = [
    "diamond",
    "line",
    "stickynote",
    "ellipse",
    "eraser",
    "freedraw",
    "text",
    "arrow",
    "rectangle",
  ];
  const widths = await page.evaluate(
    async ({ wideWidth, foldingPriority }) => {
      const { host, api } = window.__layoutProbe;
      const sizes = [];
      // Shrink the drawing pane independently of the owning window, as
      // opening Obsidian's left sidebar does.
      for (const width of [wideWidth, 800, 700, 600, 520, 460, 400]) {
        host.style.width = `${width}px`;
        await new Promise((resolve) =>
          requestAnimationFrame(() => requestAnimationFrame(resolve)),
        );
        const labels = host.querySelectorAll(
          '.selected-shape-actions-container label:has(> input[name="stroke-width"])',
        );
        const toolbar = host.querySelector(
          ".exc-region-top-center .App-toolbar",
        );
        sizes.push({
          paneWidth: api.getAppState().width,
          folded: foldingPriority.filter(
            (tool) => !toolbar.querySelector(`[data-testid="toolbar-${tool}"]`),
          ),
          buttons: Array.from(labels, (label) => {
            const { top, right, width } = label.getBoundingClientRect();
            return { top, right, width };
          }),
          rowRight: labels[0]?.parentElement.getBoundingClientRect().right,
        });
      }
      host.style.width = `${wideWidth}px`;
      await new Promise((resolve) =>
        requestAnimationFrame(() => requestAnimationFrame(resolve)),
      );
      return sizes;
    },
    { wideWidth, foldingPriority },
  );
  assert.ok(
    widths.some(({ folded }) => folded.length > 0),
    "No tools folded",
  );
  for (const { paneWidth, buttons, rowRight, folded } of widths) {
    assert.deepEqual(
      folded,
      foldingPriority.slice(0, folded.length),
      `Unexpected folded tools in a ${paneWidth}px pane`,
    );
    if (paneWidth < 600) {
      continue;
    }
    assert.equal(buttons.length, 5);
    assert.ok(
      buttons.every(
        ({ top, right, width }) =>
          top === buttons[0].top && right <= rowRight + 0.5 && width > 0,
      ),
      `Stroke-width controls wrapped or overflowed in a ${paneWidth}px pane: ${JSON.stringify(
        { buttons, rowRight },
      )}`,
    );
  }
}

async function verifyFoldedToolSelection(page, wideWidth) {
  const toolbar = page.locator(".exc-region-top-center .App-toolbar");
  const trigger = toolbar.getByRole("button", {
    name: "More tools",
    exact: true,
  });
  await page.evaluate(() => {
    window.__layoutProbe.host.style.width = "480px";
  });
  await toolbar.getByTestId("toolbar-line").waitFor({ state: "detached" });
  await trigger.click();
  const menu = page.locator(".App-toolbar__extra-tools-dropdown");
  await menu.getByTestId("toolbar-line").click();
  await page.waitForFunction(
    () => window.__layoutProbe.api.getAppState().activeTool.type === "line",
  );
  assert.match(
    await trigger.getAttribute("class"),
    /App-toolbar__extra-tools-trigger--selected/,
  );
  await page.evaluate((width) => {
    window.__layoutProbe.host.style.width = `${width}px`;
  }, wideWidth);
  await toolbar.getByTestId("toolbar-line").waitFor();
}

async function verifyToolbarAlignment(page) {
  const measure = () =>
    page.evaluate(() => {
      const { api, id, host } = window.__layoutProbe;
      const { scrollX, scrollY, zoom, offsetLeft, offsetTop } =
        api.getAppState();
      const reference = api
        .getSceneElements()
        .find((element) => element.id === id);
      const x = offsetLeft + (reference.x + scrollX) * zoom.value;
      const y = offsetTop + (reference.y + scrollY) * zoom.value;
      const toolbar = host.querySelector(".exc-region-top-center .App-toolbar");
      const measureFromScene = (element) => {
        const bounds = element.getBoundingClientRect();
        return [bounds.x - x, bounds.y - y, bounds.width, bounds.height];
      };
      return {
        toolbar: measureFromScene(toolbar),
        extraTools: measureFromScene(
          toolbar.querySelector(
            '.App-toolbar__extra-tools-trigger[title="More tools"]',
          ),
        ),
        hint: measureFromScene(toolbar.querySelector(".HintViewer")),
      };
    });
  const switchMode = async (mode) => {
    await page.evaluate((mode) => window.__layoutProbe.setMode(mode), mode);
    await page.waitForFunction(
      (mode) =>
        window.__layoutProbe.host
          .querySelector(".excalidraw")
          .classList.contains("excalidraw--tray") ===
        (mode === "tray"),
      mode,
    );
    await page.evaluate(
      () =>
        new Promise((resolve) =>
          requestAnimationFrame(() => requestAnimationFrame(resolve)),
        ),
    );
  };
  await page.evaluate(() =>
    window.__layoutProbe.host.classList.add("excalidraw-wrapper"),
  );
  await page.locator(".exc-region-top-center .HintViewer").waitFor();
  const tray = await measure();
  await switchMode("full");
  const desktop = await measure();
  await switchMode("tray");
  for (const [part, positions] of Object.entries(tray)) {
    assert.ok(
      positions.every(
        (coordinate, index) =>
          Math.abs(coordinate - desktop[part][index]) <= 0.5,
      ),
      `${part} shifts when switching between Tray and Desktop: ${JSON.stringify(
        { tray: positions, desktop: desktop[part] },
      )}`,
    );
  }
}

async function measureTrayFooter(page) {
  const footer = page.locator(".exc-region-bottom-left");
  const menu = await footer.getByTestId("main-menu-trigger").boundingBox();
  const zoom = await footer.getByTestId("zoom-menu-trigger").boundingBox();
  const undo = await footer.getByTestId("button-undo").boundingBox();
  assert.ok(menu && zoom && undo);
  return {
    menuWidth: menu.width,
    zoomFromMenu: zoom.x - menu.x - menu.width,
    undoFromZoom: undo.x - zoom.x,
  };
}

async function verifyPropertiesRail(page, width) {
  const rail = page.locator(".exc-region-top-right-host-slot");
  await rail.locator(".obsidian-right-toolbar-actions").evaluate((actions) => {
    for (let i = 0; i < 22; i++) {
      actions.append(actions.firstElementChild.cloneNode(true));
    }
  });
  const railHeight = (await rail.boundingBox()).height;
  await page.evaluate(() => {
    const { api } = window.__layoutProbe;
    api.updateScene({
      appState: { stats: { ...api.getAppState().stats, open: true } },
    });
  });
  const stats = page.locator(".exc-stats");
  await stats.waitFor();
  for (const paneWidth of [width, 510]) {
    await page.evaluate((width) => {
      window.__layoutProbe.host.style.width = `${width}px`;
    }, paneWidth);
    await page.waitForFunction(
      (width) =>
        document.querySelector(".excalidraw-container").clientWidth === width,
      paneWidth,
    );
    const toolbar = await page
      .locator(".exc-region-top-center .App-toolbar")
      .boundingBox();
    const footer = await page.locator(".exc-region-bottom").boundingBox();
    const panel = await stats.boundingBox();
    const railBox = await rail.boundingBox();
    assert.ok(toolbar && footer && panel && railBox);
    assert.ok(
      Math.abs(railHeight - railBox.height) <= 1,
      `Opening Properties changed the action rail from ${railHeight} to ${railBox.height}px`,
    );
    assert.ok(
      panel.y >= toolbar.y + toolbar.height,
      "Properties overlaps the top toolbar",
    );
    assert.ok(
      panel.x + panel.width <= railBox.x &&
        panel.y < railBox.y + railBox.height,
      "Properties is not beside the action rail",
    );
    assert.ok(
      panel.y + panel.height <= footer.y + 1,
      "Properties overlaps the footer",
    );
  }
  await stats.locator(".close").click();
  await page.evaluate((width) => {
    window.__layoutProbe.host.style.width = `${width}px`;
    const actions = document.querySelector(".obsidian-right-toolbar-actions");
    while (actions.children.length > 1) {
      actions.lastElementChild.remove();
    }
  }, width);
}

async function verifyContextMenuScroll(page) {
  const editor = page.locator(".excalidraw-container:not([data-radix-portal])");
  await page.evaluate(() => {
    window.__layoutProbe.host.style.height = "350px";
  });
  await page.waitForFunction(
    () => document.querySelector(".excalidraw-container").clientHeight === 350,
  );
  await editor.locator("canvas.interactive").click({
    button: "right",
    position: { x: 290, y: 300 },
  });
  const menu = page.locator(".context-menu .dropdown-menu-container");
  await menu.waitFor();
  const editorBox = await editor.boundingBox();
  const menuBox = await menu.boundingBox();
  assert.ok(
    menuBox.y >= editorBox.y &&
      menuBox.y + menuBox.height <= editorBox.y + editorBox.height,
    "Context menu extends outside the drawing pane",
  );
  assert.ok(
    await menu.evaluate(
      (element) => element.scrollHeight > element.clientHeight,
    ),
  );

  await menu.hover();
  await page.mouse.wheel(0, 1000);
  const lastItem = menu.getByRole("menuitem").last();
  await page.waitForFunction(() => {
    const menu = document.querySelector(
      ".context-menu .dropdown-menu-container",
    );
    const item = [...menu.querySelectorAll('[role="menuitem"]')].at(-1);
    const bounds = item.getBoundingClientRect();
    const menuBounds = menu.getBoundingClientRect();
    return (
      menu.scrollTop > 0 &&
      bounds.top >= menuBounds.top &&
      bounds.bottom <= menuBounds.bottom
    );
  });
  await lastItem.click({ trial: true });
  await page.keyboard.press("Escape");
  await menu.waitFor({ state: "hidden" });
  await page.evaluate(() => {
    window.__layoutProbe.host.style.height = "710px";
  });
  await page.waitForFunction(
    () => window.__layoutProbe.api.getAppState().height === 710,
  );
}

async function exercise(page, configuration) {
  const { mode, theme, accent, leftHanded } = configuration;
  const canvas = page.locator(".excalidraw-container");
  if (mode === "tray" && !leftHanded) {
    await verifyToolbarAlignment(page);
    await verifyContextMenuScroll(page);
  }
  if (mode !== "mobile" && !leftHanded) {
    await verifyPropertiesRail(page, configuration.width);
  }
  await canvas.focus();
  await page.getByTestId("toolbar-rectangle").click();
  await page.waitForFunction(
    () =>
      window.__layoutProbe.api.getAppState().activeTool.type === "rectangle",
  );
  await page.keyboard.press("Escape");

  const hostAction = page.getByRole("button", { name: "Host layout action" });
  const library = page.getByRole("button", { name: "Test layout Library" });
  const menu = page.getByTestId("main-menu-trigger");
  const menuBox = await menu.boundingBox();
  const canvasBox = await canvas.boundingBox();
  assert.ok(menuBox && canvasBox);
  if (mode === "tray") {
    assert.ok(
      menuBox.y > canvasBox.y + canvasBox.height / 2,
      "Tray canvas menu left its bottom controls",
    );
  } else {
    assert.ok(
      menuBox.y < canvasBox.y + canvasBox.height / 2,
      "Canvas menu left the top controls",
    );
  }
  if (leftHanded) {
    assert.ok(
      menuBox.x > canvasBox.x + canvasBox.width / 2,
      "Left-handed Tray canvas menu did not move to the right",
    );
  }
  await hostAction.click();
  await library.click();
  const librarySearch = page.locator(
    ".library-menu-items-container__search input",
  );
  await librarySearch.fill("wall");
  await librarySearch.press("Escape");
  assert.equal(await librarySearch.inputValue(), "");
  if (mode !== "mobile") {
    await hostAction.click({ trial: true });
  }
  await page.locator(".sidebar__close").click();
  await librarySearch.waitFor({ state: "hidden" });

  await menu.click();
  await page.getByTestId("search-menu-button").click();
  const canvasSearch = page.locator(".layer-ui__search input");
  await canvasSearch.fill("search needle");
  await page
    .locator(".layer-ui__result-item")
    .getByText(/search needle/i)
    .waitFor();
  if (mode !== "mobile") {
    await hostAction.click({ trial: true });
  }
  await page.locator(".sidebar__close").click();
  await canvasSearch.waitFor({ state: "hidden" });

  const trayIdle = mode === "tray" ? await measureTrayFooter(page) : null;
  if (trayIdle) {
    assert.ok(
      trayIdle.zoomFromMenu >= 0 &&
        trayIdle.zoomFromMenu < trayIdle.menuWidth / 2,
      `Empty Tray has a gap of ${trayIdle.zoomFromMenu}px before Zoom`,
    );
  }
  await page.evaluate(() => {
    const { api, id } = window.__layoutProbe;
    api.updateScene({ appState: { selectedElementIds: { [id]: true } } });
  });
  if (trayIdle) {
    const edit = page.getByRole("button", { name: "Edit", exact: true });
    await edit.waitFor();
    const group = page.locator(
      '.exc-region-bottom-left [data-region-item="editor:main-menu"]',
    );
    const background = (locator) =>
      locator.evaluate((element) => getComputedStyle(element).backgroundColor);
    assert.equal(
      await background(group),
      await background(page.locator(".zoom-actions")),
    );
    await menu.hover();
    const menuHover = await background(menu);
    for (const name of ["Edit", "Duplicate", "Delete"]) {
      const button = group.getByRole("button", { name, exact: true });
      const icon = button.locator(".ToolIcon__icon");
      const idle = await background(icon);
      await button.hover();
      assert.equal(
        await background(icon),
        menuHover,
        `${name} hover should match the menu`,
      );
      assert.notEqual(
        await background(icon),
        idle,
        `${name} has no hover highlight`,
      );
    }
    const selected = await measureTrayFooter(page);
    assert.ok(
      selected.zoomFromMenu > trayIdle.zoomFromMenu + trayIdle.menuWidth,
    );
    assert.ok(Math.abs(selected.undoFromZoom - trayIdle.undoFromZoom) <= 1);
    await edit.click();
    assert.equal(await edit.getAttribute("aria-pressed"), "true");
    await page.mouse.move(1, 1);
    assert.equal(
      await background(edit.locator(".ToolIcon__icon")),
      "rgba(0, 0, 0, 0)",
    );
  }
  const strokeTrigger = page
    .locator('button[data-openpopup="elementStroke"]:visible')
    .first();
  if (leftHanded) {
    const strokeBox = await strokeTrigger.boundingBox();
    assert.ok(
      strokeBox && strokeBox.x > canvasBox.x + canvasBox.width / 2,
      "Left-handed Tray properties did not move to the right",
    );
  }
  if (mode === "full" || mode === "tray") {
    await verifyNarrowPane(page, configuration.width);
  }
  await strokeTrigger.click();
  const picker = page.locator(".color-picker-content");
  await picker.waitFor({ state: "visible" });
  assert.equal(
    await picker.evaluate((element) =>
      element.ownerDocument.defaultView
        .getComputedStyle(element)
        .getPropertyValue("--color-primary")
        .trim()
        .toLowerCase(),
    ),
    accent,
  );
  const nextColor = picker.locator(
    '.color-picker-content--default button[aria-label$="— s"]',
  );
  const expected = (await nextColor.getAttribute("title")).match(
    /#[a-f0-9]{6}/i,
  )?.[0];
  assert.ok(expected && expected !== "#e03131");
  await nextColor.click();
  await page.waitForFunction((expected) => {
    const { api, id } = window.__layoutProbe;
    return (
      api.getSceneElements().find((element) => element.id === id)
        ?.strokeColor === expected
    );
  }, expected);
  await page.keyboard.press("Escape");
  await picker.waitFor({ state: "hidden" });

  if (trayIdle) {
    await page.evaluate(() =>
      window.__layoutProbe.api.updateScene({
        appState: { selectedElementIds: {}, openMenu: null },
      }),
    );
    await page
      .getByRole("button", { name: "Edit", exact: true })
      .waitFor({ state: "hidden" });
    const cleared = await measureTrayFooter(page);
    assert.ok(Math.abs(cleared.zoomFromMenu - trayIdle.zoomFromMenu) <= 1);
  }

  if (mode !== "mobile") {
    const beforeZoom = await page.evaluate(
      () => window.__layoutProbe.api.getAppState().zoom.value,
    );
    await page.getByTestId("zoom-menu-trigger").click();
    await page.getByTestId("zoom-menu-zoomIn").click();
    await page.waitForFunction(
      (zoom) => window.__layoutProbe.api.getAppState().zoom.value > zoom,
      beforeZoom,
    );
    await page.getByRole("button", { name: "Help", exact: true }).click();
    await page
      .getByText("Keyboard shortcuts", { exact: true })
      .first()
      .waitFor();
    await page.locator(".Modal__content").press("Escape");
    await page.waitForFunction(
      () => !window.__layoutProbe.api.getAppState().openDialog,
    );
  }
  assert.equal(
    await canvas.evaluate((element) =>
      element.classList.contains("theme--dark"),
    ),
    theme === "dark",
  );
  if (mode === "full" || mode === "tray") {
    await verifyFoldedToolSelection(page, configuration.width);
  }
  assert.equal(await page.evaluate(() => window.__layoutProbe.hits), 1);
}

export async function verifyEditorLayouts(main, onError) {
  const [popup] = await Promise.all([
    main.waitForEvent("popup"),
    main.evaluate(() => {
      window.open(location.href, "_blank", "popup,width=1000,height=800");
    }),
  ]);
  const results = [];
  popup.setDefaultTimeout(7500);
  popup.on("pageerror", (error) => onError(String(error)));
  popup.on("console", (message) => {
    if (message.type() === "error") onError(message.text());
  });
  try {
    await popup.waitForLoadState();
    await popup.evaluate(() => {
      for (const style of opener.document.head.querySelectorAll(
        'style,link[rel="stylesheet"]',
      )) {
        const copy = document.importNode(style, true);
        document.head.append(copy);
      }
    });
    for (const page of [main, popup]) {
      await page.evaluate(() => {
        document.getElementById("root").hidden = true;
      });
      for (const layout of layouts) {
        for (const theme of ["light", "dark"]) {
          const popout = page === popup;
          const configuration = {
            ...layout,
            theme,
            popout,
            accent: theme === "light" ? "#b83280" : "#51cf66",
          };
          try {
            await mount(page, configuration);
            await exercise(page, configuration);
            results.push(configuration);
          } catch (error) {
            throw new Error(
              JSON.stringify(configuration) + ": " + error.stack,
              { cause: error },
            );
          } finally {
            await page.evaluate(() => {
              const probe = window.__layoutProbe;
              if (!probe) return;
              probe.root.unmount();
              probe.dispose();
              probe.host.remove();
              delete window.__layoutProbe;
            });
          }
        }
      }
    }
    return results;
  } finally {
    await main.evaluate(() => {
      document.getElementById("root").hidden = false;
    });
    await popup.close();
  }
}
