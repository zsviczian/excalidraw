/** zsviczian -- PR #511: retain older scene and SVG consumer ellipse contracts. */
import { expect, it } from "vitest";

import {
  ARROW_LABEL_FONT_SIZE_TO_MIN_WIDTH_RATIO,
  BOUND_TEXT_PADDING,
} from "@excalidraw/common";
import {
  getBoundTextMaxHeight,
  getBoundTextMaxWidth,
  newElement,
  newTextElement,
} from "@excalidraw/element";
import { restoreElements } from "@excalidraw/excalidraw";

import type { ExcalidrawEllipseElement } from "@excalidraw/element/types";
import type { Radians } from "@excalidraw/math";

it("restores a whole ellipse from a legacy consumer that omits its arc", () => {
  const ellipse = newElement({
    type: "ellipse",
    x: 0,
    y: 0,
    width: 40,
    height: 40,
  });
  if (ellipse.type !== "ellipse") {
    throw new Error("Expected an ellipse");
  }
  const { arc, ...serialized } = ellipse;
  const legacy: ExcalidrawEllipseElement = serialized;
  expect(arc).toBeNull();
  expect(restoreElements([legacy], null)[0]).toMatchObject({
    id: ellipse.id,
    arc: null,
  });
});

it("retains legacy internal wrapping until an ellipse becomes a pie slice", () => {
  const dimensions = { x: 0, y: 0, width: 40, height: 40 };
  const ellipse = newElement({
    ...dimensions,
    type: "ellipse",
    customData: { legacyTextWrap: true },
  });
  const label = {
    ...newTextElement({ x: 0, y: 0, fontSize: 20, text: "Wide label" }),
    containerId: ellipse.id,
  };
  expect(getBoundTextMaxWidth(ellipse, label)).toBe(
    dimensions.width - 2 * BOUND_TEXT_PADDING,
  );
  expect(getBoundTextMaxHeight(ellipse, label)).toBe(
    dimensions.height - 2 * BOUND_TEXT_PADDING,
  );

  const pie = newElement({
    ...dimensions,
    type: "ellipse",
    customData: ellipse.customData,
    arc: { start: 0 as Radians, sweep: Math.PI as Radians },
  });
  expect(getBoundTextMaxWidth(pie, label)).toBe(
    label.fontSize * ARROW_LABEL_FONT_SIZE_TO_MIN_WIDTH_RATIO,
  );
  expect(getBoundTextMaxHeight(pie, label)).toBe(label.height);
});
