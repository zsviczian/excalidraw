/**
 * zsviczian -- OBS-022/026: Exercise Obsidian layout preferences through the
 * editor, including the shared right-side regions and font search.
 * See dev-docs/Obsidian/customizations.md.
 */
import React from "react";
import { render as renderControl } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { configureObsidianCommonHost } from "@excalidraw/common/commonObsidianHost";
import { CaptureUpdateAction } from "@excalidraw/history";

import type { StylesPanelMode } from "@excalidraw/common";
import type { ExcalidrawImperativeAPI } from "@excalidraw/excalidraw/types";

import { DefaultSidebar, Excalidraw } from "@excalidraw/excalidraw";
import { RadioGroup } from "../../../packages/excalidraw/components/RadioGroup";
import { API } from "../../../packages/excalidraw/tests/helpers/api";
import {
  act,
  cleanup,
  fireEvent,
  render,
  waitFor,
} from "../../../packages/excalidraw/tests/test-utils";

let dispose: (() => void) | undefined;

afterEach(() => {
  cleanup();
  dispose?.();
  dispose = undefined;
  vi.unstubAllGlobals();
});

function preferences(mode: StylesPanelMode) {
  dispose = configureObsidianCommonHost({
    protocolVersion: 1,
    getDeviceInfo: () => null,
    getDesktopUIMode: () => mode,
    getPreferredUIMode: () => mode,
    getCanvasLimits: () => ({ areaLimit: 16777216, widthHeightLimit: 32767 }),
    getHighlightColor: () => "#0076ff",
  });
}

it("names format radios without a second Obsidian tooltip", () => {
  preferences("full");
  const onChange = vi.fn();
  const { getByRole } = renderControl(
    <RadioGroup
      name="exportFileType"
      value="png"
      choices={[
        { value: "png", label: "PNG", ariaLabel: "PNG" },
        { value: "svg", label: "SVG", ariaLabel: "SVG" },
      ]}
      onChange={onChange}
    />,
  );
  const svg = getByRole("radio", { name: "SVG" });
  expect(svg.closest("[title]")).toBeNull();
  fireEvent.click(svg);
  expect(onChange).toHaveBeenCalledWith("svg");
});

describe("Obsidian right-side toolbar", () => {
  it.each([
    ["full", "desktop", ".exc-region-top-right-host-slot"],
    ["compact", "tablet", ".exc-region-top-right-host-slot"],
    ["tray", "desktop", ".exc-region-top-right-host-slot"],
    ["tray", "phone", ".tray-misc-tools-container"],
    ["mobile", "phone", ".excalidraw-ui-top-right"],
  ] as const)(
    "groups host actions and the working Library in %s with %s form factor",
    async (mode, formFactor, selector) => {
      preferences(mode);
      let api: ExcalidrawImperativeAPI | null = null;
      const { container, getByRole, queryByRole } = await render(
        <Excalidraw
          UIOptions={{ getFormFactor: () => formFactor }}
          onExcalidrawAPI={(value) => {
            api = value;
          }}
          renderTopRightUI={() => <button type="button">Host action</button>}
        >
          <DefaultSidebar.Trigger title="Open test library" />
        </Excalidraw>,
      );
      fireEvent.resize(window);
      await waitFor(() =>
        expect(api?.getEditorInterface().formFactor).toBe(formFactor),
      );
      const action = getByRole("button", { name: "Host action" });
      const library = getByRole("button", { name: "Open test library" });
      const toolbar = action.closest(selector);
      expect(toolbar).toContainElement(library);
      if (mode === "tray") {
        expect(!!container.querySelector(".tray-misc-tools-container")).toBe(
          formFactor === "phone",
        );
        const toolbarArea =
          formFactor === "phone"
            ? ".App-top-bar .App-toolbar-container"
            : ".exc-region-top-center .App-toolbar-container";
        expect(container.querySelector(toolbarArea)).not.toBeNull();
        const footerArea =
          formFactor === "phone"
            ? ".App-bottom-bar .tray-zoom"
            : ".exc-region-bottom-left .main-menu-trigger";
        expect(container.querySelector(footerArea)).not.toBeNull();
      }
      if (mode === "mobile") {
        expect(toolbar!.firstElementChild).toBe(library);
      } else if (formFactor === "phone") {
        expect(queryByRole("button", { name: "Help" })).toBeNull();
      } else {
        const help = getByRole("button", { name: "Help" });
        expect(help.closest(".exc-region-bottom-right")).not.toBeNull();
        fireEvent.click(help);
        await waitFor(() =>
          expect(api?.getAppState().openDialog?.name).toBe("help"),
        );
        act(() => api?.updateScene({ appState: { openDialog: null } }));
      }
      fireEvent.click(library);
      await waitFor(() =>
        expect(library).toHaveAttribute("aria-pressed", "true"),
      );
      if (formFactor !== "phone") {
        expect(
          toolbar?.closest(".layer-ui__wrapper--sidebar-docked"),
        ).not.toBeNull();
      }
    },
  );
});

it.each(["full", "tray"] as const)(
  "filters the font picker with Quick search in %s mode",
  async (mode) => {
    preferences(mode);
    vi.stubGlobal(
      "ResizeObserver",
      class ResizeObserver {
        observe() {}
        unobserve() {}
        disconnect() {}
      },
    );
    const text = API.createElement({ type: "text", text: "Hello" });
    let api: ExcalidrawImperativeAPI | null = null;
    const { getByTestId, findByPlaceholderText, findByText, queryByText } =
      await render(
        <Excalidraw
          onExcalidrawAPI={(value) => {
            api = value;
          }}
        />,
      );
    await waitFor(() => expect(api).not.toBeNull());
    act(() =>
      api!.updateScene({
        elements: [text],
        appState: { selectedElementIds: { [text.id]: true } },
        captureUpdate: CaptureUpdateAction.NEVER,
      }),
    );

    fireEvent.click(getByTestId("font-family-show-fonts"));
    const search = await findByPlaceholderText("Quick search");
    fireEvent.change(search, { target: { value: "Comic Shanns" } });
    expect(await findByText("Comic Shanns")).toBeInTheDocument();
    expect(queryByText("Excalifont")).toBeNull();
  },
);
