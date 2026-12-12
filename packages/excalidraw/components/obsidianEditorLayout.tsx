/**
 * zsviczian -- OBS-022: Keep Obsidian layout preferences and the scrollable
 * action rail behind the editor's existing regions. See the upstream region
 * integration in dev-docs/Obsidian/pr-503-merge-review.md.
 */
import React from "react";

import { DEFAULT_SIDEBAR, getPreferredUIMode } from "@excalidraw/common";
import { hasObsidianCommonHost } from "@excalidraw/common/commonObsidianHost";

import type { EditorInterface } from "@excalidraw/common";
import type { UIAppState } from "../types";

export const getObsidianEditorLayout = (
  editor: EditorInterface,
  appState: Pick<
    UIAppState,
    "viewModeEnabled" | "zenModeEnabled" | "openSidebar"
  >,
) => {
  const preferredPhoneUIMode =
    editor.formFactor === "phone" ? getPreferredUIMode("phone") : null;
  const isTrayMode =
    !(appState.viewModeEnabled || appState.zenModeEnabled) &&
    (preferredPhoneUIMode ?? editor.desktopUIMode) === "tray";
  const isMobileMode = preferredPhoneUIMode === "mobile";
  const isObsidianDesktop =
    editor.formFactor !== "phone" && hasObsidianCommonHost();
  const isDesktopTray = isTrayMode && isObsidianDesktop;

  return {
    isTrayMode,
    isMobileMode,
    isDesktopTray,
    usesPhoneLayout: isMobileMode || (isTrayMode && !isDesktopTray),
    shiftBesideSidebar:
      isObsidianDesktop &&
      (appState.openSidebar?.name === DEFAULT_SIDEBAR.name ||
        (isDesktopTray && !!appState.openSidebar)),
  };
};

export const getObsidianRightRail = ({
  isDesktopTray,
  hostActions,
  libraryTrigger,
  paneHeight,
  showStats,
}: {
  isDesktopTray: boolean;
  hostActions: React.ReactElement | null | undefined;
  libraryTrigger: React.ReactNode;
  paneHeight: number;
  showStats: boolean;
}) => {
  if (!isDesktopTray && !(hasObsidianCommonHost() && hostActions)) {
    return null;
  }

  // Scroll actions independently so the Library and Help remain reachable.
  const availableHeight = `calc(${paneHeight}px - 2 * var(--editor-container-padding) - var(--obsidian-rail-vertical-clearance))`;
  return {
    maxHeight: !(paneHeight > 0)
      ? undefined
      : showStats
      ? `min(${availableHeight}, 55vh, ${paneHeight * 0.8}px)`
      : availableHeight,
    content: (
      <>
        {hostActions && (
          <div className="obsidian-right-toolbar-actions">{hostActions}</div>
        )}
        {libraryTrigger}
      </>
    ),
  };
};
