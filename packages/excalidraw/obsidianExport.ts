/**
 * Public export compatibility adapters for Obsidian and community scripts.
 * Author: zsviczian
 * Reference: https://github.com/zsviczian/excalidraw/pull/468
 * Upstream replaced these flat options with exportScene. Keep the public host
 * contract while delegating all rendering to that single upstream pipeline.
 */
import { MIME_TYPES } from "@excalidraw/common";

import { getNonDeletedElements } from "@excalidraw/element";

import type {
  ExcalidrawFrameLikeElement,
  NonDeleted,
  NonDeletedExcalidrawElement,
} from "@excalidraw/element/types";

import { getDefaultAppState } from "./appState";
import {
  copyBlobToClipboardAsPng,
  copyTextToSystemClipboard,
  copyToClipboard,
} from "./clipboard";
import { restoreAppState, restoreElements } from "./data/restore";
import {
  exportScene,
  exportToClipboard as exportSceneToClipboard,
  getExportConfigFromAppState,
} from "./scene/export";

import type { AppState, BinaryFiles } from "./types";
import type { LargePngFileExport } from "./scene/tiledPng";

export { MIME_TYPES };

type ExportOpts = {
  /** restored before exporting */
  elements: readonly NonDeletedExcalidrawElement[];
  appState?: Partial<Omit<AppState, "offsetTop" | "offsetLeft">>;
  files: BinaryFiles | null;
  maxWidthOrHeight?: number;
  exportingFrame?: NonDeleted<ExcalidrawFrameLikeElement> | null;
  getDimensions?: (
    width: number,
    height: number,
  ) => { width: number; height: number; scale?: number };
};

/**
 * zsviczian -- #519. Share legacy sizing across PNG and canvas exports.
 * Compute the viewport numerically so a tiled export never sizes a canvas
 * to the full output. The drawing scale may differ from the viewport ratio.
 */
const getRasterOptions = ({
  elements,
  appState,
  files,
  maxWidthOrHeight,
  getDimensions,
  exportPadding,
  exportingFrame,
}: ExportOpts & {
  exportPadding?: number;
}) => {
  const restoredAppState = restoreAppState(appState, null);
  return {
    data: { elements, appState, files },
    config: {
      ...getExportConfigFromAppState(restoredAppState),
      padding: exportPadding,
      exportingFrame,
      // Legacy raster exports ignore exportScale unless maxWidthOrHeight is set.
      scale: 1,
      environment: {
        getRasterDimensions(width: number, height: number) {
          let dimensions;
          if (maxWidthOrHeight) {
            if (typeof getDimensions === "function") {
              console.warn(
                "`getDimensions()` is ignored when `maxWidthOrHeight` is supplied.",
              );
            }
            const max = Math.max(width, height);
            const scale =
              maxWidthOrHeight < max
                ? maxWidthOrHeight / max
                : appState?.exportScale ?? 1;
            dimensions = {
              width: width * scale,
              height: height * scale,
              scale,
            };
          } else {
            dimensions = getDimensions?.(width, height) ?? { width, height };
          }
          return {
            width: Math.trunc(dimensions.width),
            height: Math.trunc(dimensions.height),
            scale: dimensions.scale ?? 1,
          };
        },
      },
    },
  };
};

export const exportToCanvas = (opts: ExportOpts & { exportPadding?: number }) =>
  exportScene({ type: "canvas", ...getRasterOptions(opts) });

export const exportToBlob = async (
  opts: ExportOpts & {
    mimeType?: string;
    quality?: number;
    exportPadding?: number;
    largeFileExport?: LargePngFileExport;
  },
): Promise<Blob> => {
  let { mimeType = MIME_TYPES.png, quality } = opts;

  if (mimeType === MIME_TYPES.png) {
    if (typeof quality === "number") {
      console.warn(
        `"quality" will be ignored for "${MIME_TYPES.png}" mimeType`,
      );
    }
    const { data, config } = getRasterOptions(opts);
    return exportScene({
      type: "png",
      data,
      config: {
        ...config,
        embedScene: opts.appState?.exportEmbedScene,
        largeFileExport: opts.largeFileExport,
      },
    });
  }

  // typo in MIME type (should be "jpeg")
  if (mimeType === "image/jpg") {
    mimeType = MIME_TYPES.jpg;
  }

  if (mimeType === MIME_TYPES.jpg && !opts.appState?.exportBackground) {
    console.warn(
      `Defaulting "exportBackground" to "true" for "${MIME_TYPES.jpg}" mimeType`,
    );
    opts = {
      ...opts,
      appState: { ...opts.appState, exportBackground: true },
    };
  }

  const canvas = await exportToCanvas(opts);

  quality = quality ? quality : /image\/jpe?g/.test(mimeType) ? 0.92 : 0.8;

  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (!blob) {
          return reject(new Error("couldn't export to blob"));
        }
        resolve(blob);
      },
      mimeType,
      quality,
    );
  });
};

export const exportToSvg = async ({
  elements,
  appState = getDefaultAppState(),
  files = {},
  exportPadding,
  renderEmbeddables,
  exportingFrame,
  skipInliningFonts,
  inlineRestrictedFonts, // zsviczian: local preview only
  reuseImages,
}: Omit<ExportOpts, "getDimensions"> & {
  exportPadding?: number;
  renderEmbeddables?: boolean;
  skipInliningFonts?: true;
  inlineRestrictedFonts?: boolean;
  reuseImages?: boolean;
}): Promise<SVGSVGElement> => {
  const restoredAppState = restoreAppState(appState, null);
  return exportScene({
    type: "svg",
    data: { elements, appState, files },
    config: {
      ...getExportConfigFromAppState(restoredAppState),
      padding: exportPadding,
      exportingFrame,
      renderEmbeddables,
      skipInliningFonts,
      inlineRestrictedFonts,
      reuseImages,
      embedScene: restoredAppState.exportEmbedScene,
    },
  });
};

export const exportToClipboard = async (
  opts:
    | Parameters<typeof exportSceneToClipboard>[0]
    | (ExportOpts & {
        mimeType?: string;
        quality?: number;
        type: "png" | "svg" | "json";
      }),
) => {
  if ("data" in opts) {
    return exportSceneToClipboard(opts);
  }
  if (opts.type === "svg") {
    const svg = await exportToSvg(opts);
    await copyTextToSystemClipboard(svg.outerHTML);
  } else if (opts.type === "png") {
    await copyBlobToClipboardAsPng(
      exportToBlob({ ...opts, largeFileExport: undefined }),
    );
  } else if (opts.type === "json") {
    await copyToClipboard(
      getNonDeletedElements(restoreElements(opts.elements, null)),
      opts.files,
    );
  } else {
    throw new Error("Invalid export type");
  }
};
