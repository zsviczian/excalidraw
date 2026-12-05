import { DEFAULT_EXPORT_PADDING, EDITOR_LS_KEYS } from "@excalidraw/common";
// zsviczian -- match exportScene's white canvas and dark-mode filter, not host CSS variables.
import { COLOR_WHITE, applyDarkModeFilter } from "@excalidraw/common";

import { convertToExcalidrawElements } from "@excalidraw/element";

import type { RenderEnvironment } from "@excalidraw/element";
import type {
  NonDeletedExcalidrawElement,
  Theme,
} from "@excalidraw/element/types";

import { exportScene } from "../../scene/export";

import { EditorLocalStorage } from "../../data/EditorLocalStorage";
import { prepareMermaidSVGInsert } from "../../obsidianUtils"; // zsviczian -- plugin #3027 owns SVG conversion choice

import { isModuleLoadError } from "./utils/mermaidError";

import type { MermaidToExcalidrawLibProps } from "./types";

import type { AppClassProperties, BinaryFiles } from "../../types";

export const resetPreview = ({
  canvasRef,
  setError,
}: {
  canvasRef: React.RefObject<HTMLDivElement | null>;
  setError: (error: Error | null) => void;
}) => {
  const canvasNode = canvasRef.current;

  if (!canvasNode) {
    return;
  }
  const parent = canvasNode.parentElement;
  if (!parent) {
    return;
  }
  parent.style.background = "";
  setError(null);
  canvasNode.replaceChildren();
};

export const convertMermaidToExcalidraw = async ({
  canvasRef,
  mermaidToExcalidrawLib,
  mermaidDefinition,
  setError,
  data,
  theme,
  renderEnvironment,
}: {
  canvasRef: React.RefObject<HTMLDivElement | null>;
  mermaidToExcalidrawLib: MermaidToExcalidrawLibProps;
  mermaidDefinition: string;
  setError: (error: Error | null) => void;
  data: React.MutableRefObject<{
    elements: readonly NonDeletedExcalidrawElement[];
    files: BinaryFiles | null;
  }>;
  theme: Theme;
  /** the host's environment (`app.renderEnvironment`), to measure labels with */
  renderEnvironment?: RenderEnvironment;
}): Promise<{ success: true } | { success: false; error?: Error }> => {
  const canvasNode = canvasRef.current;
  const parent = canvasNode?.parentElement;

  if (!canvasNode || !parent) {
    return { success: false };
  }

  if (!mermaidDefinition) {
    resetPreview({ canvasRef, setError });
    return { success: false };
  }

  // zsviczian -- Obsidian may override --default-bg-color independently of the preview.
  const previewBackground = applyDarkModeFilter(COLOR_WHITE, theme === "dark");

  let ret;
  try {
    const api = await mermaidToExcalidrawLib.api;

    try {
      ret = await api.parseMermaidToExcalidraw(mermaidDefinition);
    } catch (err: unknown) {
      const originalParseError = err as Error;

      // a chunk that failed to load (after retries) won't load for the
      // quote-fixed definition either
      if (isModuleLoadError(err) || !mermaidDefinition.includes('"')) {
        return { success: false, error: originalParseError };
      }

      try {
        ret = await api.parseMermaidToExcalidraw(
          mermaidDefinition.replace(/"/g, "'"),
        );
      } catch {
        // Keep the original error so line/column references stay aligned with
        // the user's unmodified input.
        return { success: false, error: originalParseError };
      }
    }

    const { elements, files = {} } = ret;
    setError(null);

    data.current = {
      elements: convertToExcalidrawElements(
        // zsviczian START -- retain editable source for legacy/image diagram kinds, #475
        // elements,
        elements.map((el) =>
          el.type === "image"
            ? { ...el, customData: { mermaidText: mermaidDefinition } }
            : el,
        ),
        // zsviczian END
        { regenerateIds: true, renderEnvironment },
      ),
      files,
    };

    const canvas = await exportScene({
      type: "canvas",
      data: {
        elements: data.current.elements,
        files: data.current.files,
      },
      config: {
        padding: DEFAULT_EXPORT_PADDING,
        maxWidthOrHeight:
          Math.max(parent.offsetWidth, parent.offsetHeight) *
          (parent.ownerDocument.defaultView?.devicePixelRatio ?? 1),
        theme,
      },
    });

    // zsviczian START -- keep the surrounding preview the same color as its exported canvas.
    // parent.style.background = "var(--default-bg-color)";
    parent.style.background = previewBackground;
    // zsviczian END
    canvasNode.replaceChildren(canvas);
    return { success: true };
  } catch (err: any) {
    // zsviczian START -- retain the matching background on export failure too.
    // parent.style.background = "var(--default-bg-color)";
    parent.style.background = previewBackground;
    // zsviczian END
    if (mermaidDefinition) {
      setError(err);
    }

    // Return error so caller can display meaningful error message
    return { success: false, error: err };
  }
};
export const saveMermaidDataToStorage = (mermaidDefinition: string) => {
  EditorLocalStorage.set(
    EDITOR_LS_KEYS.MERMAID_TO_EXCALIDRAW,
    mermaidDefinition,
  );
};

// zsviczian START -- plugin #3027: await the host only for SVG-backed Mermaid insertion
// export const insertToEditor = ({
export const insertToEditor = async ({
  app,
  data,
  text,
  shouldSaveMermaidDataToStorage,
}: {
  app: AppClassProperties;
  data: React.MutableRefObject<{
    elements: readonly NonDeletedExcalidrawElement[];
    files: BinaryFiles | null;
  }>;
  text?: string;
  shouldSaveMermaidDataToStorage?: boolean;
}) => {
  // zsviczian END
  // zsviczian START -- plugin #3027: yield the dialog to the host prompt before insertion
  // const { elements: newElements, files } = data.current;
  let { elements: newElements, files } = data.current;
  const prepare = prepareMermaidSVGInsert(app, data.current);
  if (prepare) {
    app.setOpenDialog(null);
    if (shouldSaveMermaidDataToStorage && text) {
      saveMermaidDataToStorage(text);
    }
    const prepared = await prepare().catch((error: unknown) => {
      console.error("Obsidian SVG diagram insertion failed", error);
      return null;
    });
    if (!prepared || app.api.isDestroyed) {
      return;
    }
    ({ elements: newElements, files } = prepared);
  }
  // zsviczian END

  if (!newElements.length) {
    return;
  }

  app.addElementsFromPasteOrLibrary({
    elements: newElements,
    files,
    position: "center",
    fit: "scale-down",
  });
  app.setOpenDialog(null);

  if (shouldSaveMermaidDataToStorage && text) {
    saveMermaidDataToStorage(text);
  }
};
