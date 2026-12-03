/**
 * zsviczian -- #475: real mounted host metrics without legacy window.h helpers.
 * Host-supplied metrics must survive the upstream binding/history extraction,
 * while Obsidian retains raw Markdown and the public refreshAllArrows entry.
 * Author: zsviczian. https://github.com/zsviczian/excalidraw/pull/475
 */
import React from "react";
import { act, cleanup, render, waitFor } from "@testing-library/react";

import { ARROW_TYPE } from "@excalidraw/common";
import { isArrowElement } from "@excalidraw/element";
import { pointFrom } from "@excalidraw/math";

import type { RenderEnvironment } from "@excalidraw/element";
import type { ExcalidrawTextElement } from "@excalidraw/element/types";

import { Excalidraw, convertToExcalidrawElements } from "../index";
import { useApp } from "../components/App.context";
import { actionAlignTop } from "../actions/actionAlign";
import { actionChangeArrowType } from "../actions/actionProperties";

import type { AppClassProperties, ExcalidrawImperativeAPI } from "../types";
import type App from "../components/App";

afterEach(cleanup);

const label = "aaaa bbbb cccc dddd eeee ffff";
const environment: RenderEnvironment = {
  createCanvas: () => document.createElement("canvas"),
  createImage: () => document.createElement("img"),
  textMetrics: { getLineWidth: (text) => text.length * 5 },
};

it("retains host label metrics and raw text when aligning bound shapes", async () => {
  let app!: AppClassProperties;
  let api!: ExcalidrawImperativeAPI;
  const Probe = () => {
    app = useApp();
    return null;
  };
  const elements = convertToExcalidrawElements(
    [
      { type: "rectangle", id: "A", x: 0, y: 0, width: 100, height: 100 },
      { type: "rectangle", id: "B", x: 400, y: 10, width: 100, height: 100 },
      {
        type: "arrow",
        id: "arrow",
        x: 100,
        y: 50,
        points: [pointFrom(0, 0), pointFrom(300, 0)],
        start: { id: "A" },
        end: { id: "B" },
        label: { text: label },
      },
    ],
    { regenerateIds: false, renderEnvironment: environment },
  );
  render(
    <Excalidraw
      renderEnvironment={environment}
      renderTopRightUI={() => <Probe />}
      onExcalidrawAPI={(value) => {
        if (value) {
          api = value;
        }
      }}
      initialData={{ elements }}
    />,
  );
  await waitFor(() => expect(app && api?.getAppState().isLoading).toBe(false));
  expect(app.renderEnvironment).toBe(environment);
  act(() => {
    api.selectElements(
      api.getSceneElements().filter((e) => e.id === "A" || e.id === "B"),
    );
    // zsviczian -- #477 AppContext supplies the real App; only this internal
    // action-manager assertion crosses the public hook's narrower type.
    (app as App).actionManager.executeAction(actionAlignTop, "keyboard");
  });
  await waitFor(() =>
    expect(api.getSceneElements().find((e) => e.id === "B")?.y).toBe(0),
  );
  const text = api
    .getSceneElements()
    .find((e) => e.type === "text") as ExcalidrawTextElement;
  expect(text.text).toBe(label);
  expect(text.rawText).toBe(label);
  expect(text.width).toBe(145);
  act(() => api.refreshAllArrows());
  expect(
    api.getSceneElements().every((e) => !("moveMidPointsWithElement" in e)),
  ).toBe(true);
});

// zsviczian -- PR #501: the public host refresh preserves an inside-bound elbow created by the toolbar.
it("preserves inside anchors through elbow conversion and the Obsidian arrow refresh", async () => {
  let app!: App;
  let api!: ExcalidrawImperativeAPI;
  const Probe = () => {
    app = useApp() as App;
    return null;
  };
  const elements = convertToExcalidrawElements(
    [
      { type: "rectangle", id: "A", x: 0, y: 0, width: 100, height: 100 },
      { type: "rectangle", id: "B", x: 400, y: 70, width: 100, height: 100 },
      {
        type: "arrow",
        id: "inside-arrow",
        x: 32,
        y: 35,
        points: [pointFrom(0, 0), pointFrom(405, 96)],
        start: { id: "A" },
        end: { id: "B" },
      },
    ],
    { regenerateIds: false, renderEnvironment: environment },
  );
  const startBinding = {
    elementId: "A",
    mode: "inside",
    fixedPoint: [0.32, 0.35],
  } as const;
  const endBinding = {
    elementId: "B",
    mode: "inside",
    fixedPoint: [0.37, 0.61],
  } as const;
  for (const element of elements) {
    if (isArrowElement(element)) {
      Object.assign(element, { startBinding, endBinding });
    }
  }
  render(
    <Excalidraw
      renderEnvironment={environment}
      renderTopRightUI={() => <Probe />}
      onExcalidrawAPI={(value) => {
        if (value) {
          api = value;
        }
      }}
      initialData={{ elements }}
    />,
  );
  await waitFor(() => expect(app && api?.getAppState().isLoading).toBe(false));
  const arrow = () => api.getSceneElements().find(isArrowElement)!;
  act(() => {
    api.selectElements([arrow()]);
    app.actionManager.executeAction(
      actionChangeArrowType,
      "ui",
      ARROW_TYPE.elbow,
    );
  });
  await waitFor(() => expect(arrow().elbowed).toBe(true));
  act(() => api.refreshAllArrows());
  expect(arrow()).toMatchObject({ startBinding, endBinding });
  const { x, y, points } = arrow();
  const [startX, startY] = points[0];
  const [endX, endY] = points[points.length - 1];
  expect(x + startX).toBeCloseTo(32);
  expect(y + startY).toBeCloseTo(35);
  expect(x + endX).toBeCloseTo(437);
  expect(y + endY).toBeCloseTo(131);
  for (const id of ["A", "B"]) {
    const target = api.getSceneElements().find((element) => element.id === id);
    expect(target?.boundElements).toEqual([
      { id: "inside-arrow", type: "arrow" },
    ]);
  }
});
