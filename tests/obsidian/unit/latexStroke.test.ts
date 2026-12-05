/** zsviczian -- LaTeX stroke selection for the Obsidian insertion follow-up to #3093. */
import { expect, it } from "vitest";

import { newImageElement, syncInvalidIndices } from "@excalidraw/element";

import { actionChangeStrokeColor } from "../../../packages/excalidraw/actions/actionProperties";
import { getDefaultAppState } from "../../../packages/excalidraw/appState";
import { canChangeStrokeColor } from "../../../packages/excalidraw/components/shapeActionPredicates";
import {
  configureObsidianExcalidrawHost,
  OBSIDIAN_EXCALIDRAW_HOST_PROTOCOL_VERSION,
} from "../../../packages/excalidraw/obsidianExcalidrawHost";

import type { AppClassProperties, AppState } from "../../../packages/excalidraw/types";

it("exposes and changes stroke ink only for LaTeX images in Obsidian", async () => {
  const ordinary = newImageElement({ type: "image", x: 0, y: 0 });
  const latex = newImageElement({
    type: "image",
    x: 120,
    y: 0,
    customData: { latex: "x^2" },
  });
  const appState = {
    ...getDefaultAppState(),
    selectedElementIds: { [latex.id]: true, [ordinary.id]: true },
  } as AppState;
  expect(canChangeStrokeColor(appState, [latex])).toBe(false);

  const dispose = configureObsidianExcalidrawHost({
    protocolVersion: OBSIDIAN_EXCALIDRAW_HOST_PROTOCOL_VERSION,
    getZoomStep: () => 0.1,
    getZoomMin: () => 0.1,
    getZoomMax: () => 30,
    getZoomToFitMaxLevel: () => 10,
    isDoubleTapEraserEnabled: () => false,
    isPenModeCrosshairVisible: () => false,
    isSingleFingerPanningEnabled: () => false,
    isDoubleClickTextEditingDisabled: () => false,
    isContextMenuDisabled: () => false,
    shouldSyncElementLinkWithText: () => true,
    loadFontFromFile: async () => undefined,
    getMermaid: async () => {
      throw Error("Equation stroke does not use Mermaid");
    },
    runAction() {},
    prepareMermaidSVGInsert: async (_id, diagram) => diagram,
    getLabel: (key) => key,
    attachInlineLinkSuggester: () => ({
      isBlockingKeys: () => false,
      close() {},
    }),
  });
  try {
    expect(canChangeStrokeColor(appState, [ordinary])).toBe(false);
    expect(canChangeStrokeColor(appState, [latex])).toBe(true);
    const result = await actionChangeStrokeColor.perform(
      syncInvalidIndices([ordinary, latex]),
      appState,
      { color: "#e03131" },
      {} as AppClassProperties,
    );
    expect(result && result.elements).toEqual([
      ordinary,
      expect.objectContaining({
        id: latex.id,
        strokeColor: "#e03131",
        customData: latex.customData,
      }),
    ]);
    expect(result && result.appState).toMatchObject({
      currentItemStrokeColor: "#e03131",
    });
  } finally {
    dispose();
  }
  expect(canChangeStrokeColor(appState, [latex])).toBe(false);
});
