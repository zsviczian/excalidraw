import React from "react";

import { showSelectedShapeActions } from "@excalidraw/element";

import clsx from "clsx";

import type { NonDeletedExcalidrawElement } from "@excalidraw/element/types";

import type { EditorInterface } from "@excalidraw/common";

import { useTunnels } from "../context/tunnels";
import { t } from "../i18n";
import { getScrollToContentState, isSomeElementSelected } from "../scene";
import { SCROLLBAR_WIDTH, SCROLLBAR_MARGIN } from "../scene/scrollbars";

import { actionToggleMinimap, actionToggleStats } from "../actions";

import { SelectedShapeActions, ZoomActions } from "./Actions";
import { FixedSideContainer } from "./FixedSideContainer";
import { Island } from "./Island";
import { Section } from "./Section";
import Stack from "./Stack";
import { Stats } from "./Stats";
import { Toolbar } from "./Toolbar";

import { Tooltip } from "./Tooltip";

import { Minimap } from "./Minimap/Minimap";

import type { ActionManager } from "../actions/manager";
import type {
  AppClassProperties,
  AppProps,
  AppState,
  ExcalidrawProps,
  UIAppState,
} from "../types";
import type { JSX } from "react";

type TrayMenuProps = {
  actionToast?: JSX.Element | null;
  appState: UIAppState;
  actionManager: ActionManager;
  renderJSONExportDialog: () => React.ReactNode;
  renderImageExportDialog: () => React.ReactNode;
  setAppState: React.Component<any, AppState>["setState"];
  elements: readonly NonDeletedExcalidrawElement[];
  onLockToggle: () => void;
  onPenModeToggle: AppClassProperties["togglePenMode"];

  renderTopRightUI?: (
    isMobile: boolean,
    appState: UIAppState,
  ) => JSX.Element | null;
  renderCustomStats?: ExcalidrawProps["renderCustomStats"];
  renderSidebars: () => JSX.Element | null;
  editorInterface: EditorInterface;
  renderWelcomeScreen: boolean;
  UIOptions: AppProps["UIOptions"];
  app: AppClassProperties;
};

const TraySelectionActions = ({
  appState,
  elements,
  actionManager,
}: Pick<TrayMenuProps, "appState" | "elements" | "actionManager">) => {
  const canEdit = showSelectedShapeActions(appState, elements);
  const hasSelection = isSomeElementSelected(elements, appState);
  if (!canEdit && !hasSelection && !appState.multiElement) {
    return null;
  }
  return (
    <div className="tray-selection-actions">
      {canEdit && actionManager.renderAction("toggleTrayEditMenu")}
      {(hasSelection || appState.multiElement) &&
        actionManager.renderAction(
          appState.multiElement ? "finalize" : "duplicateSelection",
        )}
      {hasSelection && actionManager.renderAction("deleteSelectedElements")}
    </div>
  );
};

/** The desktop regions supply the toolbar, sidebar, and navigation controls. */
export const DesktopTrayCanvasMenu = ({
  appState,
  elements,
  actionManager,
  renderWelcomeScreen,
}: Pick<
  TrayMenuProps,
  "appState" | "elements" | "actionManager" | "renderWelcomeScreen"
>) => {
  const { MainMenuTunnel, WelcomeScreenMenuHintTunnel } = useTunnels();
  return (
    <>
      <div style={{ position: "relative" }}>
        <MainMenuTunnel.Out />
        {renderWelcomeScreen && <WelcomeScreenMenuHintTunnel.Out />}
      </div>
      {appState.openDialog?.name !== "elementLinkSelector" && (
        <TraySelectionActions
          appState={appState}
          elements={elements}
          actionManager={actionManager}
        />
      )}
    </>
  );
};

export const TrayMenu = ({
  actionToast,
  appState,
  elements,
  actionManager,
  setAppState,
  onLockToggle,
  onPenModeToggle,
  renderTopRightUI,
  renderCustomStats,
  renderSidebars,
  editorInterface,
  renderWelcomeScreen,
  UIOptions,
  app,
}: TrayMenuProps) => {
  const {
    WelcomeScreenCenterTunnel,
    MainMenuTunnel,
    DefaultSidebarTriggerTunnel,
  } = useTunnels();
  // zsviczian -- the tray owns its footer; use upstream's action gate for
  // UI opt-out, navigation and minimum editor height. PR #483.
  const minimapUIEnabled = actionManager.isActionEnabled(actionToggleMinimap);
  const renderToolbar = () => {
    const shouldShowStats = //zsviczian
      appState.stats.open &&
      !appState.zenModeEnabled &&
      !appState.viewModeEnabled;
    return (
      <FixedSideContainer
        side="top"
        className="App-top-bar"
        sidepanelOpen={!!appState.openSidebar}
      >
        {renderWelcomeScreen && <WelcomeScreenCenterTunnel.Out />}
        <Section heading="shapes">
          {(heading: React.ReactNode) => (
            <Stack.Col gap={4} align="center">
              <Stack.Row gap={1} className="App-toolbar-container">
                <Toolbar
                  app={app}
                  appState={appState}
                  setAppState={setAppState}
                  UIOptions={UIOptions}
                  onPenModeToggle={onPenModeToggle}
                  onLockToggle={onLockToggle}
                  heading={heading}
                />
                <div
                  className="tray-misc-tools-container"
                  style={
                    app.ownerDocument.body?.classList.contains("mod-rtl")
                      ? {
                          right: "inherit",
                          left: "calc(var(--editor-container-padding) * -1)",
                        }
                      : undefined
                  }
                >
                  {renderTopRightUI?.(
                    editorInterface.formFactor === "phone",
                    appState,
                  )}
                  <DefaultSidebarTriggerTunnel.Out />
                </div>
              </Stack.Row>
            </Stack.Col>
          )}
        </Section>
        <div //zsviczian
          className={clsx("obsidian-mobile-stats zen-mode-transition", {
            "transition-right": appState.zenModeEnabled,
          })}
          style={{
            marginRight: "4rem",
          }}
        >
          {shouldShowStats && ( //zsviczian
            <Stats
              app={app}
              onClose={() => {
                actionManager.executeAction(actionToggleStats);
              }}
              renderCustomStats={renderCustomStats}
            />
          )}
        </div>
      </FixedSideContainer>
    );
  };

  const renderAppToolbar = () => {
    if (appState.viewModeEnabled) {
      return; //zsviczian
    }
    if (appState.openDialog?.name === "elementLinkSelector") {
      return (
        //zsviczian (see original below)
        <div className="App-toolbar-content">
          <MainMenuTunnel.Out />
        </div>
      );
    }
    /*
    if (
      appState.viewModeEnabled ||
      appState.openDialog?.name === "elementLinkSelector"
    ) {
      return (
        <div className="App-toolbar-content">
          <MainMenuTunnel.Out />
        </div>
      );
    }
    */

    return (
      <div className="App-toolbar-content">
        <MainMenuTunnel.Out />
        <TraySelectionActions
          appState={appState}
          elements={elements}
          actionManager={actionManager}
        />
        <div>
          <Tooltip label={t("buttons.undo")} delay>
            {actionManager.renderAction("undo")}
          </Tooltip>
          <Tooltip label={t("buttons.redo")} delay>
            {actionManager.renderAction("redo")}
          </Tooltip>
        </div>
      </div>
    );
  };

  return (
    <>
      {renderSidebars()}
      {!appState.viewModeEnabled &&
        appState.openDialog?.name !== "elementLinkSelector" &&
        renderToolbar()}
      <div
        className="App-bottom-bar"
        style={{
          marginBottom: SCROLLBAR_WIDTH + SCROLLBAR_MARGIN, //* 2, zsviczian
          marginLeft: SCROLLBAR_WIDTH + SCROLLBAR_MARGIN * 2,
          marginRight: SCROLLBAR_WIDTH + SCROLLBAR_MARGIN * 2,
        }}
      >
        <Island padding={0}>
          {actionToast && (
            <div className="tray-action-toast">{actionToast}</div>
          )}
          {appState.openMenu === "shape" &&
          !appState.viewModeEnabled &&
          appState.openDialog?.name !== "elementLinkSelector" &&
          showSelectedShapeActions(appState, elements) ? (
            <Section
              className="App-tray-menu"
              heading="selectedShapeActions"
              style={{ maxHeight: app.state.height * 0.8 }}
            >
              <SelectedShapeActions
                appState={appState}
                elementsMap={app.scene.getNonDeletedElementsMap()}
                renderAction={actionManager.renderAction}
                app={app}
              />
            </Section>
          ) : null}
          <footer className="App-toolbar">
            {renderAppToolbar()}
            {appState.scrolledOutside &&
              !appState.openMenu &&
              !appState.openSidebar && (
                <button
                  type="button"
                  className="scroll-back-to-content"
                  onClick={() => {
                    setAppState((appState) => ({
                      ...getScrollToContentState(elements, appState),
                    }));
                  }}
                >
                  {t("buttons.scrollBackToContent")}
                </button>
              )}
          </footer>
        </Island>
        <Island padding={1} className="tray-zoom" style={{ marginLeft: `4px` }}>
          {minimapUIEnabled && appState.minimapEnabled && <Minimap />}
          <ZoomActions
            actionManager={actionManager}
            zoomUIEnabled={app.isUIControlEnabled("zoom")}
            minimapUIEnabled={minimapUIEnabled}
            zenModeEnabled={appState.zenModeEnabled}
          />
        </Island>
      </div>
    </>
  );
};
