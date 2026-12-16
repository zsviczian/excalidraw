import { pointFrom } from "@excalidraw/math";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";

import {
  BUCKET_FILL_BACKGROUND_PICKS,
  COLOR_PALETTE,
  DEFAULT_ELEMENT_BACKGROUND_COLOR_PALETTE,
  ARROW_TYPE,
  DEFAULT_FONT_FAMILY,
  DEFAULT_FONT_SIZE,
  ROUNDNESS,
  STROKE_WIDTH_KEYS,
  VERTICAL_ALIGN,
  KEYS,
  randomInteger,
  arrayToMap,
  getFontFamilyString,
  getLineHeight,
  isTransparent,
  getStrokeWidthByKey,
  reduceToCommonValue,
  invariant,
  FONT_SIZES,
  type StrokeWidthKey,
} from "@excalidraw/common";

import {
  canBecomePolygon,
  normalizeStickyNote,
  getNonDeletedElements,
  isNonDeletedElement,
  syncStickyNoteInk,
} from "@excalidraw/element";

import {
  bindBindingElement,
  calculateFixedPointForElbowArrowBinding,
  updateBoundElements,
} from "@excalidraw/element";

import { LinearElementEditor } from "@excalidraw/element";

import { newElementWith } from "@excalidraw/element";
import { getArrowheadForPicker } from "@excalidraw/element";
import { removeAllElementsFromFrame } from "@excalidraw/element"; // zsviczian -- marker frames cannot own member elements

import {
  getBoundTextElement,
  getBaseFontSize,
  getBaseFontSizeUpdate,
  redrawTextBoundingBox,
} from "@excalidraw/element";

import {
  isArrowElement,
  isBoundToContainer,
  isElbowArrow,
  isLinearElement,
  isLineElement,
  isStickyNoteElement,
  isTextElement,
  isUsingAdaptiveRadius,
} from "@excalidraw/element";

import {
  getColorTargetElement,
  getColorUpdate,
  hasFillStyle,
  // hasStrokeColor, // zsviczian -- use the element-aware predicate for equation images
} from "@excalidraw/element";

import {
  updateElbowArrowPoints,
  updateElbowArrowRoute,
  toggleLinePolygonState,
} from "@excalidraw/element";

import {
  deriveStylesPanelMode,
  isFontMetadataAvailable,
} from "@excalidraw/common";

import {
  CaptureUpdateAction,
  type CaptureUpdateActionType,
} from "@excalidraw/history";

import { hasObsidianElementStrokeColor } from "../obsidianUtils"; // zsviczian -- LaTeX has editable stroke ink

import type { FontFamily } from "@excalidraw/common";

import type { LocalPoint, Radians } from "@excalidraw/math";

import type {
  Arrowhead,
  ElementsMap,
  ExcalidrawBindableElement,
  ExcalidrawElbowArrowElement,
  ExcalidrawElement,
  ExcalidrawFreeDrawElement,
  ExcalidrawLinearElement,
  ExcalidrawTextElement,
  ExcalidrawFrameElement, // zsviczian -- marker frame actions use the frame element type
  FixedPointBinding,
  StrokeVariability,
  NonDeleted,
  NonDeletedExcalidrawElement,
  TextAlign,
  VerticalAlign,
} from "@excalidraw/element/types";

import type { ElementUpdate, Scene } from "@excalidraw/element";

import { trackEvent } from "../analytics";
import { RadioSelection } from "../components/RadioSelection";
import { IconButton } from "../components/IconButton";
import { ColorPicker } from "../components/ColorPicker/ColorPicker";
import { FontPicker } from "../components/FontPicker/FontPicker";
import { IconPicker } from "../components/IconPicker";
import { Range } from "../components/Range";
import {
  ArrowheadArrowIcon,
  ArrowheadBarIcon,
  ArrowheadCircleIcon,
  ArrowheadTriangleIcon,
  ArrowheadNoneIcon,
  StrokeStyleDashedIcon,
  StrokeStyleDottedIcon,
  TextAlignTopIcon,
  TextAlignBottomIcon,
  TextAlignMiddleIcon,
  FillHachureIcon,
  FillCrossHatchIcon,
  FillSolidIcon,
  SloppinessArchitectIcon,
  SloppinessArtistIcon,
  SloppinessCartoonistIcon,
  StrokeWidthThinIcon,
  StrokeWidthBaseIcon,
  StrokeWidthBoldIcon,
  StrokeWidthExtraBoldIcon,
  FontSizeSmallIcon,
  FontSizeMediumIcon,
  FontSizeLargeIcon,
  FontSizeExtraLargeIcon,
  EdgeSharpIcon,
  EdgeRoundIcon,
  TextAlignLeftIcon,
  TextAlignCenterIcon,
  TextAlignRightIcon,
  FillZigZagIcon,
  ArrowheadTriangleOutlineIcon,
  ArrowheadCircleOutlineIcon,
  ArrowheadDiamondIcon,
  ArrowheadDiamondOutlineIcon,
  fontSizeIcon,
  sharpArrowIcon,
  roundArrowIcon,
  elbowArrowIcon,
  ArrowheadCardinalityExactlyOneIcon,
  ArrowheadCardinalityManyIcon,
  ArrowheadCardinalityOneIcon,
  ArrowheadCardinalityOneOrManyIcon,
  ArrowheadCardinalityZeroOrManyIcon,
  ArrowheadCardinalityZeroOrOneIcon,
  markerFrameIcon,
  strokeVariabilityConstantIcon,
  strokeVariabilityVariableIcon,
  StrokeWidthExtraThinIcon,
  FontSizeExtraSmallIcon,
} from "../components/icons";

import { getLanguage, t } from "../i18n";
import {
  canHaveArrowheads,
  getSelectedElements,
  getTargetElements,
  isSomeElementSelected,
} from "../scene";

import { isFullPanelMode, t2 } from "../obsidianUtils";
import {
  withCaretPositionPreservation,
  restoreCaretPosition,
} from "../hooks/useTextEditorFocus";

import { getShortcutKey } from "../shortcut";

import {
  getColorTargetAppStateUpdates,
  resolveColorTarget,
} from "./colorTargets";
import { register } from "./register";

import { highlighterStrokeWidths } from "../appState";

import type {
  AppClassProperties,
  AppState,
  HighlighterStrokeWidthKey,
  Primitive,
} from "../types";

const FONT_SIZE_RELATIVE_INCREASE_STEP = 0.1;

const getStylesPanelInfo = (app: AppClassProperties) => {
  const stylesPanelMode = deriveStylesPanelMode(app.editorInterface);
  return {
    stylesPanelMode,
    isCompact: !(stylesPanelMode === "full" || stylesPanelMode === "tray"), //zsviczian
    isMobile: stylesPanelMode === "mobile",
  } as const;
};

export const changeProperty = (
  elements: readonly ExcalidrawElement[],
  appState: AppState,
  callback: (element: NonDeletedExcalidrawElement) => ExcalidrawElement,
  includeBoundText = false,
) => {
  const selectedElementIds = arrayToMap(
    getSelectedElements(elements, appState, {
      includeBoundTextElement: includeBoundText,
    }),
  );

  return elements.map((element) => {
    if (
      selectedElementIds.get(element.id) ||
      element.id === appState.editingTextElement?.id
    ) {
      // selected & editing elements are non-deleted
      if (!isNonDeletedElement(element)) {
        // SAFETY: This should never happen, but log it just in case
        console.error(
          "[NONDELETED][INVARIANT] changeProperty(): skipping deleted selected/editing element",
        );
      }
      const nextElement = callback(element as NonDeletedExcalidrawElement);
      // sticky notes keep their data invariants (never-transparent colors,
      // solid fill, minimum size) whatever property was written; a no-op
      // normalization returns the same object
      return isStickyNoteElement(nextElement)
        ? normalizeStickyNote(nextElement)
        : nextElement;
    }
    return element;
  });
};

export const getFormValue = function <T extends Primitive>(
  elements: readonly ExcalidrawElement[],
  app: AppClassProperties,
  /**
   * input value (usually the element attribute value,
   * but depends on what the action's PanelComponent input expects)
   */
  getValue: (element: ExcalidrawElement) => T,
  elementPredicate: true | ((element: ExcalidrawElement) => boolean),
  defaultValue: T | ((isSomeElementSelected: boolean) => T),
): T {
  const editingTextElement = app.state.editingTextElement;
  const nonDeletedElements = getNonDeletedElements(elements);

  let ret: T | null = null;

  if (editingTextElement) {
    ret = getValue(editingTextElement);
  }

  if (!ret) {
    const hasSelection = isSomeElementSelected(nonDeletedElements, app.state);

    if (hasSelection) {
      const selectedElements = app.scene.getSelectedElements(app.state);
      const targetElements =
        elementPredicate === true
          ? selectedElements
          : selectedElements.filter((el) => elementPredicate(el));

      ret =
        reduceToCommonValue(targetElements, getValue) ??
        (typeof defaultValue === "function"
          ? defaultValue(true)
          : defaultValue);
    } else {
      ret =
        typeof defaultValue === "function" ? defaultValue(false) : defaultValue;
    }
  }

  return ret;
};

const offsetElementAfterFontResize = (
  prevElement: ExcalidrawTextElement,
  nextElement: ExcalidrawTextElement,
  scene: Scene,
) => {
  if (isBoundToContainer(nextElement) || !nextElement.autoResize) {
    return nextElement;
  }
  return scene.mutateElement(nextElement, {
    x:
      prevElement.textAlign === "left"
        ? prevElement.x
        : prevElement.x +
          (prevElement.width - nextElement.width) /
            (prevElement.textAlign === "center" ? 2 : 1),
    // centering vertically is non-standard, but for Excalidraw I think
    // it makes sense
    y: prevElement.y + (prevElement.height - nextElement.height) / 2,
  });
};

const changeFontSize = (
  elements: readonly ExcalidrawElement[],
  appState: AppState,
  app: AppClassProperties,
  getNewFontSize: (element: ExcalidrawTextElement) => number,
  fallbackValue?: ExcalidrawTextElement["fontSize"],
) => {
  const newFontSizes = new Set<number>();
  const elementsMap = app.scene.getNonDeletedElementsMap();

  const updatedElements = changeProperty(
    elements,
    appState,
    (oldElement) => {
      if (isTextElement(oldElement)) {
        const newFontSize = getNewFontSize(oldElement);
        newFontSizes.add(newFontSize);
        const container = app.scene.getContainerElement(oldElement);

        let newElement: ExcalidrawTextElement = newElementWith(
          oldElement,
          getBaseFontSizeUpdate(oldElement, newFontSize, elementsMap),
        );
        redrawTextBoundingBox(
          newElement,
          container,
          app.scene,
          app.renderEnvironment,
        );

        newElement = offsetElementAfterFontResize(
          oldElement,
          newElement,
          app.scene,
        );

        return newElement;
      }
      return oldElement;
    },
    true,
  );

  // Update arrow elements after text elements have been updated
  getSelectedElements(elements, appState, {
    includeBoundTextElement: true,
  }).forEach((element) => {
    if (isTextElement(element)) {
      updateBoundElements(element, app.scene, {
        renderEnvironment: app.renderEnvironment,
      });
    }
  });

  return {
    elements: updatedElements,
    appState: {
      ...appState,
      // update state only if we've set all select text elements to
      // the same font size
      currentItemFontSize:
        newFontSizes.size === 1
          ? [...newFontSizes][0]
          : fallbackValue ?? appState.currentItemFontSize,
    },
    captureUpdate: CaptureUpdateAction.IMMEDIATELY,
  };
};

// -----------------------------------------------------------------------------

export const actionChangeStrokeColor = register<
  Partial<AppState> & { color?: string }
>({
  name: "changeStrokeColor",
  label: "labels.stroke",
  trackEvent: false,
  perform: (elements, appState, value) => {
    const { color, ...appStateUpdates } = value ?? {};
    if (color === undefined) {
      return {
        appState: { ...appState, ...appStateUpdates },
        captureUpdate: CaptureUpdateAction.EVENTUALLY,
      };
    }
    // resolved from the state the action runs against — never from the
    // render-time closure of the memoized picker (see `resolveColorTarget`)
    const target = resolveColorTarget(appState, elements, "strokeColor");
    const elementsMap = arrayToMap(elements);
    // zsviczian START -- preserve independently styled text in selected non-sticky containers
    const selectedContainerIds = new Set(
      getSelectedElements(elements, appState, {
        includeBoundTextElement: false,
      })
        .filter((element) => element.boundElements)
        .map((element) => element.id),
    );
    // zsviczian END

    return {
      // a note and its label share one ink: coloring the label while editing
      // it (no selection) colors the note too — the footer paints with it
      elements: syncStickyNoteInk(
        changeProperty(
          elements,
          appState,
          (el) => {
            // zsviczian START -- sticky notes retain upstream's single-ink behavior
            if (
              isTextElement(el) &&
              el.containerId &&
              selectedContainerIds.has(el.containerId)
            ) {
              const container = elementsMap.get(el.containerId);
              if (
                container &&
                !isStickyNoteElement(container) &&
                container.strokeColor !== el.strokeColor
              ) {
                return el;
              }
            }
            // zsviczian END
            // return hasStrokeColor(el.type) // zsviczian -- keep the upstream type-only predicate
            return hasObsidianElementStrokeColor(el) // zsviczian -- apply ink to equation images
              ? newElementWith(
                  el,
                  getColorUpdate(el, "strokeColor", color, elementsMap),
                )
              : el;
          },
          true,
        ),
        elementsMap,
      ),
      appState: {
        ...appState,
        ...appStateUpdates,
        ...getColorTargetAppStateUpdates(target, color),
      },
      captureUpdate: CaptureUpdateAction.IMMEDIATELY,
    };
  },
  PanelComponent: ({ elements, appState, updateData, app }) => {
    const target = resolveColorTarget(appState, elements, "strokeColor");
    // a note has no stroke: its "stroke" is the ink of its text and footer
    const label =
      target.kind === "sticky" ? t("labels.textColor") : t("labels.stroke");

    return (
      <>
        {isFullPanelMode(app) && ( //zsviczian -- the Obsidian tray is also a full panel
          <h3 aria-hidden="true">{label}</h3>
        )}
        <ColorPicker
          topPicks={target.topPicks}
          palette={target.palette}
          customizableTopPicks={target.customizableTopPicks}
          excludedColors={target.excludedColors}
          type="elementStroke"
          label={label}
          color={getFormValue(
            elements,
            app,
            (element) => element.strokeColor,
            true,
            (hasSelection) => (!hasSelection ? target.currentValue : null),
          )}
          onChange={(color) => updateData({ color })}
          elements={elements}
          appState={appState}
          updateData={updateData}
        />
      </>
    );
  },
});

export const actionChangeBackgroundColor = register<
  Partial<AppState> & { color?: string }
>({
  name: "changeBackgroundColor",
  label: "labels.changeBackground",
  trackEvent: false,
  perform: (elements, appState, value, app) => {
    const { color, ...appStateUpdates } = value ?? {};
    if (color === undefined) {
      return {
        appState: { ...appState, ...appStateUpdates },
        captureUpdate: CaptureUpdateAction.EVENTUALLY,
      };
    }
    const target = resolveColorTarget(appState, elements, "backgroundColor");
    const elementsMap = arrayToMap(elements);

    let nextElements;

    const selectedElements = app.scene.getSelectedElements(appState);
    const shouldEnablePolygon =
      !isTransparent(color) &&
      // `every` is vacuously true with nothing selected (editing text)
      selectedElements.length > 0 &&
      selectedElements.every(
        (el) => isLineElement(el) && canBecomePolygon(el.points),
      );

    if (shouldEnablePolygon) {
      const selectedElementsMap = arrayToMap(selectedElements);
      nextElements = elements.map((el) => {
        if (selectedElementsMap.has(el.id) && isLineElement(el)) {
          return newElementWith(el, {
            backgroundColor: color,
            ...toggleLinePolygonState(el, true),
          });
        }
        return el;
      });
    } else {
      nextElements = changeProperty(elements, appState, (el) =>
        // a note's label passes the pick on to the note (below)
        getColorTargetElement(el, "backgroundColor", elementsMap) === el
          ? newElementWith(
              el,
              getColorUpdate(el, "backgroundColor", color, elementsMap),
            )
          : el,
      );
      // editing a note's label (no selection): the label has no fill, the
      // pick colors the note — text and background in one editing pass
      const editingText =
        appState.editingTextElement &&
        elementsMap.get(appState.editingTextElement.id);
      const editingTarget =
        editingText &&
        getColorTargetElement(editingText, "backgroundColor", elementsMap);
      if (editingTarget && editingTarget !== editingText) {
        nextElements = nextElements.map((el) =>
          el.id === editingTarget.id
            ? newElementWith(
                el,
                getColorUpdate(el, "backgroundColor", color, elementsMap),
              )
            : el,
        );
      }
    }

    return {
      elements: nextElements,
      appState: {
        ...appState,
        ...appStateUpdates,
        ...getColorTargetAppStateUpdates(target, color),
      },
      captureUpdate: CaptureUpdateAction.IMMEDIATELY,
    };
  },
  PanelComponent: ({ elements, appState, updateData, app }) => {
    const target = resolveColorTarget(appState, elements, "backgroundColor");
    // while editing a note's label the picker shows and sets the note's fill
    const elementsMap = app.scene.getNonDeletedElementsMap();

    return (
      <>
        {isFullPanelMode(app) && ( //zsviczian -- the Obsidian tray is also a full panel
          <h3 aria-hidden="true">{t("labels.background")}</h3>
        )}
        <ColorPicker
          topPicks={target.topPicks}
          palette={target.palette}
          customizableTopPicks={target.customizableTopPicks}
          excludedColors={target.excludedColors}
          type="elementBackground"
          label={t("labels.background")}
          color={getFormValue(
            elements,
            app,
            (element) =>
              getColorTargetElement(element, "backgroundColor", elementsMap)
                .backgroundColor,
            true,
            (hasSelection) => (!hasSelection ? target.currentValue : null),
          )}
          onChange={(color) => updateData({ color })}
          elements={elements}
          appState={appState}
          updateData={updateData}
        />
      </>
    );
  },
});

export const actionChangeBucketFillBackgroundColor = register<
  Pick<AppState, "currentItemBackgroundColor">
>({
  name: "changeBucketFillBackgroundColor",
  label: "labels.changeBackground",
  trackEvent: false,
  // the bucket fill tool has no element to mutate; it shares
  // `currentItemBackgroundColor` but hides `transparent` (an invisible fill
  // would be a no-op) and shows the effective fallback color instead
  perform: (elements, appState, value) => {
    return {
      appState: {
        ...appState,
        ...value,
      },
      captureUpdate: CaptureUpdateAction.EVENTUALLY,
    };
  },
  PanelComponent: ({ elements, appState, updateData, app }) => {
    return (
      <>
        {isFullPanelMode(app) && ( //zsviczian -- the Obsidian tray is also a full panel
          <h3 aria-hidden="true">{t("labels.background")}</h3>
        )}
        <ColorPicker
          topPicks={
            //zsviczian
            appState.colorPalette?.topPicks?.elementBackground ??
            BUCKET_FILL_BACKGROUND_PICKS
          }
          palette={
            //zsviczian
            appState.colorPalette?.elementBackground ??
            DEFAULT_ELEMENT_BACKGROUND_COLOR_PALETTE
          }
          // hidden rather than removed from the palette so the remaining
          // colors keep their usual hotkeys (w for white etc.)
          excludedColors={[COLOR_PALETTE.transparent]}
          // customized independently of the background picker's picks even
          // though both drive `currentItemBackgroundColor` — the bucket
          // strip's defaults and use case differ (no transparent)
          customizableTopPicks="bucketFill"
          type="elementBackground"
          label={t("labels.background")}
          color={app.bucketFill.getBucketFillBackgroundColor(
            appState.currentItemBackgroundColor,
          )}
          onChange={(color) =>
            updateData({ currentItemBackgroundColor: color })
          }
          elements={elements}
          appState={appState}
          updateData={updateData}
        />
      </>
    );
  },
});

export const actionChangeFillStyle = register<ExcalidrawElement["fillStyle"]>({
  name: "changeFillStyle",
  label: "labels.fill",
  trackEvent: false,
  perform: (elements, appState, value, app) => {
    trackEvent(
      "element",
      "changeFillStyle",
      `${value} (${
        app.editorInterface.formFactor === "phone" ? "mobile" : "desktop"
      })`,
    );
    return {
      elements: changeProperty(elements, appState, (el) =>
        hasFillStyle(el.type) ? newElementWith(el, { fillStyle: value }) : el,
      ),
      appState: { ...appState, currentItemFillStyle: value },
      captureUpdate: CaptureUpdateAction.IMMEDIATELY,
    };
  },
  PanelComponent: ({ elements, appState, updateData, app }) => {
    const selectedElements = getSelectedElements(elements, appState);
    const selectedFillStyleElements = selectedElements.filter((element) =>
      hasFillStyle(element.type),
    );
    const allElementsZigZag =
      selectedFillStyleElements.length > 0 &&
      selectedFillStyleElements.every((el) => el.fillStyle === "zigzag");

    return (
      <fieldset>
        <legend>{t("labels.fill")}</legend>
        <div className="buttonList">
          <RadioSelection
            type="button"
            options={[
              {
                value: "hachure",
                text: `${
                  allElementsZigZag ? t("labels.zigzag") : t("labels.hachure")
                } (${getShortcutKey("Alt-Click")})`,
                icon: allElementsZigZag ? FillZigZagIcon : FillHachureIcon,
                active: allElementsZigZag ? true : undefined,
                testId: `fill-hachure`,
              },
              {
                value: "cross-hatch",
                text: t("labels.crossHatch"),
                icon: FillCrossHatchIcon,
                testId: `fill-cross-hatch`,
              },
              {
                value: "solid",
                text: t("labels.solid"),
                icon: FillSolidIcon,
                testId: `fill-solid`,
              },
            ]}
            value={getFormValue(
              elements,
              app,
              (element) => element.fillStyle,
              (element) => hasFillStyle(element.type),
              (hasSelection) =>
                hasSelection ? null : appState.currentItemFillStyle,
            )}
            onClick={(value, event) => {
              const nextValue =
                event.altKey &&
                value === "hachure" &&
                selectedFillStyleElements.every(
                  (el) => el.fillStyle === "hachure",
                )
                  ? "zigzag"
                  : value;

              updateData(nextValue);
            }}
          />
        </div>
      </fieldset>
    );
  },
});

const getStrokeWidthKeyForElement = (
  element: ExcalidrawElement,
): StrokeWidthKey | null => {
  return (
    STROKE_WIDTH_KEYS.find(
      (key) => getStrokeWidthByKey(element.type, key) === element.strokeWidth,
    ) ?? null
  );
};

const getStrokeWidthForElement = (
  element: ExcalidrawElement,
  strokeWidthKey: StrokeWidthKey,
): ExcalidrawElement["strokeWidth"] => {
  return getStrokeWidthByKey(element.type, strokeWidthKey);
};

export const actionChangeStrokeWidth = register<
  StrokeWidthKey | HighlighterStrokeWidthKey
>({
  name: "changeStrokeWidth",
  label: "labels.strokeWidth",
  trackEvent: false,
  perform: (elements, appState, value) => {
    invariant(value, "actionChangeStrokeWidth: value must be defined");

    if (value === "highlighterFine" || value === "highlighterBold") {
      return {
        elements: changeProperty(elements, appState, (el) =>
          el.type === "freedraw"
            ? newElementWith(el, {
                strokeWidth: highlighterStrokeWidths[value],
              })
            : el,
        ),
        appState: { ...appState, currentHighlighterStrokeWidthKey: value },
        captureUpdate: CaptureUpdateAction.IMMEDIATELY,
      };
    }

    return {
      elements: changeProperty(elements, appState, (el) =>
        newElementWith(el, {
          strokeWidth: getStrokeWidthForElement(el, value),
        }),
      ),
      appState: {
        ...appState,
        currentItemStrokeWidthKey: value,
        currentItemStrokeWidth: undefined, //zsviczian
      },
      captureUpdate: CaptureUpdateAction.IMMEDIATELY,
    };
  },
  PanelComponent: ({ elements, appState, updateData, app, data }) => (
    <fieldset>
      <legend>{t("labels.strokeWidth")}</legend>
      <div className="buttonList">
        <RadioSelection<StrokeWidthKey | HighlighterStrokeWidthKey>
          group="stroke-width"
          // zsviczian START -- preserve the fork’s five pen widths
          options={
            appState.activeTool.variant === "highlighter"
              ? [
                  {
                    value: "highlighterFine",
                    text: t("labels.thin"),
                    icon: StrokeWidthBaseIcon,
                    testId: "strokeWidth-highlighterFine",
                  },
                  {
                    value: "highlighterBold",
                    text: t("labels.bold"),
                    icon: StrokeWidthExtraBoldIcon,
                    testId: "strokeWidth-highlighterBold",
                  },
                ]
              : [
                  {
                    value: "extraThin",
                    text: t("labels.extraThin"),
                    icon: StrokeWidthExtraThinIcon, //zsviczian
                    testId: "strokeWidth-extraThin",
                  },
                  {
                    value: "thin",
                    text: t("labels.thin"),
                    icon: StrokeWidthThinIcon, //zsviczian
                    testId: "strokeWidth-thin",
                  },
                  {
                    value: "medium",
                    text: t("labels.medium"),
                    icon: StrokeWidthBaseIcon, //zsviczian
                    testId: "strokeWidth-medium",
                  },
                  {
                    value: "bold",
                    text: t("labels.bold"),
                    icon: StrokeWidthBoldIcon, //zsviczian
                    testId: "strokeWidth-bold",
                  },
                  {
                    value: "extraBold",
                    text: t("labels.extraBold"),
                    icon: StrokeWidthExtraBoldIcon, //zsviczian
                    testId: "strokeWidth-extraBold",
                  },
                ]
          }
          // zsviczian END
          value={getFormValue(
            elements,
            app,
            (element) => {
              if (appState.activeTool.variant === "highlighter") {
                if (
                  element.strokeWidth ===
                  highlighterStrokeWidths.highlighterFine
                ) {
                  return "highlighterFine";
                }
                if (
                  element.strokeWidth ===
                  highlighterStrokeWidths.highlighterBold
                ) {
                  return "highlighterBold";
                }
                return null;
              }
              return getStrokeWidthKeyForElement(element);
            },
            (element) => element.hasOwnProperty("strokeWidth"),
            (hasSelection) =>
              hasSelection
                ? null
                : appState.activeTool.variant === "highlighter"
                ? appState.currentHighlighterStrokeWidthKey
                : appState.currentItemStrokeWidthKey,
          )}
          onChange={(value) => updateData(value)}
        />
      </div>
    </fieldset>
  ),
});

export const actionChangeSloppiness = register<ExcalidrawElement["roughness"]>({
  name: "changeSloppiness",
  label: "labels.sloppiness",
  trackEvent: false,
  perform: (elements, appState, value) => {
    return {
      elements: changeProperty(elements, appState, (el) =>
        newElementWith(el, {
          seed: randomInteger(),
          roughness: value,
        }),
      ),
      appState: { ...appState, currentItemRoughness: value },
      captureUpdate: CaptureUpdateAction.IMMEDIATELY,
    };
  },
  PanelComponent: ({ elements, appState, updateData, app, data }) => (
    <fieldset>
      <legend>{t("labels.sloppiness")}</legend>
      <div className="buttonList">
        <RadioSelection
          group="sloppiness"
          options={[
            {
              value: 0,
              text: t("labels.architect"),
              icon: SloppinessArchitectIcon,
            },
            {
              value: 1,
              text: t("labels.artist"),
              icon: SloppinessArtistIcon,
            },
            {
              value: 2,
              text: t("labels.cartoonist"),
              icon: SloppinessCartoonistIcon,
            },
          ]}
          value={getFormValue(
            elements,
            app,
            (element) => element.roughness,
            (element) => element.hasOwnProperty("roughness"),
            (hasSelection) =>
              hasSelection ? null : appState.currentItemRoughness,
          )}
          onChange={(value) => updateData(value)}
        />
      </div>
    </fieldset>
  ),
});

export const actionChangeFreedrawMode = register<StrokeVariability>({
  name: "changeFreedrawMode",
  label: "labels.pressure",
  trackEvent: false,
  perform: (elements, appState, value) => {
    const variability = value || "constant";

    return {
      elements: changeProperty(elements, appState, (el) => {
        if (el.type !== "freedraw") {
          return el;
        }
        return newElementWith(el, {
          strokeOptions: {
            ...el.strokeOptions,
            variability,
          },
        }) as ExcalidrawElement;
      }),
      appState: {
        ...appState,
        ...(appState.activeTool.variant === "highlighter"
          ? { currentHighlighterStrokeVariability: variability }
          : { currentItemStrokeVariability: variability }),
      },
      captureUpdate: CaptureUpdateAction.IMMEDIATELY,
    };
  },
  PanelComponent: ({ elements, appState, updateData, app, data }) => {
    const currentStrokeVariability =
      appState.activeTool.variant === "highlighter"
        ? appState.currentHighlighterStrokeVariability
        : appState.currentItemStrokeVariability;
    const strokeVariability =
      getFormValue(
        elements,
        app,
        (element) =>
          (element as ExcalidrawFreeDrawElement).strokeOptions?.variability,
        (element) => element.type === "freedraw",
        (hasSelection) => (hasSelection ? null : currentStrokeVariability),
      ) ?? currentStrokeVariability;

    // in the compact UI the pressure setting is rendered as a single button
    // that cycles between the two variability modes on click
    if (data?.cycle) {
      const isVariable = strokeVariability === "variable";
      return (
        <IconButton
          type="button"
          icon={
            isVariable
              ? strokeVariabilityVariableIcon
              : strokeVariabilityConstantIcon
          }
          title={t("labels.pressure")}
          aria-label={t("labels.pressure")}
          onClick={() => updateData(isVariable ? "constant" : "variable")}
        />
      );
    }

    return (
      <fieldset>
        <legend>{t("labels.pressure")}</legend>
        <div className="buttonList">
          <RadioSelection<StrokeVariability>
            group="strokeOptions.variability"
            options={[
              {
                value: "constant",
                text: t("labels.pressure_constant"),
                icon: strokeVariabilityConstantIcon,
              },
              {
                value: "variable",
                text: t("labels.pressure_variable"),
                icon: strokeVariabilityVariableIcon,
              },
            ]}
            value={strokeVariability}
            onChange={(value) => updateData(value)}
          />
        </div>
      </fieldset>
    );
  },
});

export const actionChangeStrokeStyle = register<
  ExcalidrawElement["strokeStyle"]
>({
  name: "changeStrokeStyle",
  label: "labels.strokeStyle",
  trackEvent: false,
  perform: (elements, appState, value) => {
    return {
      elements: changeProperty(elements, appState, (el) =>
        newElementWith(el, {
          strokeStyle: value,
        }),
      ),
      appState: { ...appState, currentItemStrokeStyle: value },
      captureUpdate: CaptureUpdateAction.IMMEDIATELY,
    };
  },
  PanelComponent: ({ elements, appState, updateData, app, data }) => (
    <fieldset>
      <legend>{t("labels.strokeStyle")}</legend>
      <div className="buttonList">
        <RadioSelection
          group="strokeStyle"
          options={[
            {
              value: "solid",
              text: t("labels.strokeStyle_solid"),
              icon: StrokeWidthBaseIcon,
            },
            {
              value: "dashed",
              text: t("labels.strokeStyle_dashed"),
              icon: StrokeStyleDashedIcon,
            },
            {
              value: "dotted",
              text: t("labels.strokeStyle_dotted"),
              icon: StrokeStyleDottedIcon,
            },
          ]}
          value={getFormValue(
            elements,
            app,
            (element) => element.strokeStyle,
            (element) => element.hasOwnProperty("strokeStyle"),
            (hasSelection) =>
              hasSelection ? null : appState.currentItemStrokeStyle,
          )}
          onChange={(value) => updateData(value)}
        />
      </div>
    </fieldset>
  ),
});

export const actionChangeOpacity = register<ExcalidrawElement["opacity"]>({
  name: "changeOpacity",
  label: "labels.opacity",
  trackEvent: false,
  perform: (elements, appState, value) => {
    return {
      elements: changeProperty(
        elements,
        appState,
        (el) =>
          newElementWith(el, {
            opacity: value,
          }),
        true,
      ),
      appState: {
        ...appState,
        ...(appState.activeTool.variant === "highlighter"
          ? { currentHighlighterOpacity: value }
          : { currentItemOpacity: value }),
      },
      captureUpdate: CaptureUpdateAction.IMMEDIATELY,
    };
  },
  PanelComponent: ({ elements, appState, app, updateData }) => {
    const currentOpacity =
      appState.activeTool.variant === "highlighter"
        ? appState.currentHighlighterOpacity
        : appState.currentItemOpacity;
    const opacity = getFormValue(
      elements,
      app,
      (element) => element.opacity,
      true,
      (hasSelection) => (hasSelection ? null : currentOpacity),
    );

    return (
      <Range
        label={t("labels.opacity")}
        value={opacity ?? currentOpacity}
        hasCommonValue={opacity !== null}
        onChange={updateData}
        min={0}
        max={100}
        step={10}
        testId="opacity"
      />
    );
  },
});

let scaleFontSize = false; //zsviczian
let useFibonacci = false; //zsviczian
//zsviczian
//with a random noise of +-0.05 to avoid duplicates
const fibonacciValues = [
  [
    110.92, 68.56, 42.38, 26.22, 16.21, 10, 6.17, 3.81, 2.37, 1.48, 0.91, 0.56,
    0.34,
  ],
  [
    177.38, 109.63, 67.75, 41.9, 25.91, 16, 9.9, 6.14, 3.83, 2.29, 1.47, 0.9,
    0.57,
  ],
  [
    287.06, 177.43, 109.64, 67.73, 41.92, 26, 16.01, 9.92, 6.1, 3.75, 2.34,
    1.41, 0.87,
  ],
  [
    464.44, 287.11, 177.44, 109.65, 67.76, 42, 25.9, 15.97, 9.93, 6.12, 3.82,
    2.3, 1.46,
  ],
  [
    751.52, 464.45, 287.08, 177.42, 109.67, 68, 41.89, 25.93, 15.99, 9.88, 6.07,
    3.77, 2.35,
  ],
];

//zsviczian
const normalValues = [
  [
    136.67, 91.13, 60.74, 40.51, 26.98, 18.01, 12, 8.01, 5.34, 3.54, 2.36,
    1.59, 1.04, 0.72, 0.48,
  ],
  [
    182.22, 121.46, 80, 53, 35.99, 23.96, 16, 10.68, 7.1, 4.74, 3.16, 2.11,
    1.45, 0.97, 0.66,
  ],
  [
    227.82, 151.88, 101.25, 67.51, 44.95, 29.98, 20, 13.31, 8.85, 5.97, 3.95,
    2.68, 1.77, 1.19, 0.82,
  ],
  [
    318.96, 212.59, 141.8, 94.51, 62.98, 42.01, 28, 18.63, 12.45, 8.26, 5.52,
    3.7, 2.47, 1.61, 1.07,
  ],
  [
    410.02, 273.42, 182.28, 121.5, 81, 54, 36, 24.01, 16.05, 10.69, 7.13, 4.78,
    3.12, 2.07, 1.38,
  ],
];

//zsviczian
const valueToIndex: { [key: number]: number } = {
  12: 0,
  16: 1,
  20: 2,
  28: 3,
  36: 4,
};

//zsviczian
const getFibonacciFontSize = (zoom: number, buttonValue: number): number => {
  const index = valueToIndex[buttonValue];
  if (typeof index !== "number") {
    return buttonValue;
  }
  const range = [
    [0, 0.12],
    [0.12, 0.19],
    [0.19, 0.31],
    [0.31, 0.5],
    [0.5, 0.81],
    [0.81, 1.31],
    [1.31, 2.12],
    [2.12, 3.43],
    [3.43, 5.54],
    [5.54, 8.97],
    [8.97, 14.52],
    [14.52, 23.49],
    [23.49, 100],
  ];
  for (let i = 0; i < range.length; i++) {
    const [from, to] = range[i];
    if (zoom >= from && zoom < to) {
      return fibonacciValues[index][i];
      break;
    }
  }
  return buttonValue;
};

//zsviczian
const getScaledFontSize = (zoom: number, buttonValue: number): number => {
  const index = valueToIndex[buttonValue];
  if (typeof index !== "number") {
    return buttonValue;
  }
  const range = [
    [0, 0.11],
    [0.11, 0.16],
    [0.16, 0.25],
    [0.25, 0.37],
    [0.37, 0.56],
    [0.56, 0.83],
    [0.83, 1.25],
    [1.25, 1.88],
    [1.88, 2.81],
    [2.81, 4.22],
    [4.22, 6.33],
    [6.33, 9.49],
    [9.49, 14.24],
    [14.24, 21.36],
    [21.36, 100],
  ];
  for (let i = 0; i < range.length; i++) {
    const [from, to] = range[i];
    if (zoom >= from && zoom < to) {
      return normalValues[index][i];
      break;
    }
  }
  return buttonValue;
};

//zsviczian
const findIndex = (values: number[][], value: number): number | null => {
  for (let i = 0; i < values.length; i++) {
    const idx = values[i].indexOf(value);
    if (idx !== -1) {
      return i;
    }
  }
  return null;
};

//zsviczian
export const getFontSize = (size: number, zoom: number): number => {
  zoom = scaleFontSize ? zoom : 1;
  let normalizedSizeIdx = findIndex(fibonacciValues, size);
  if (normalizedSizeIdx === null) {
    normalizedSizeIdx = findIndex(normalValues, size);
  }
  if (normalizedSizeIdx === null) {
    return size;
  }
  size = [12, 16, 20, 28, 36][normalizedSizeIdx];
  const nextValue = useFibonacci
    ? getFibonacciFontSize(zoom, size)
    : getScaledFontSize(zoom, size);
  return nextValue ?? size;
};

export const actionChangeFontSize = register<ExcalidrawTextElement["fontSize"]>(
  {
    name: "changeFontSize",
    label: "labels.fontSize",
    trackEvent: false,
    perform: (elements, appState, value, app) => {
      return changeFontSize(
        elements,
        appState,
        app,
        () => {
          invariant(value, "actionChangeFontSize: Expected a font size value");
          return value;
        },
        value,
      );
    },
    PanelComponent: ({ elements, appState, updateData, app, data }) => {
      // zsviczian - start insert
      let selectedElements = getSelectedElements(elements, appState).filter(
        (el) => isTextElement(el),
      ) as ExcalidrawTextElement[];
      if (selectedElements.length === 0) {
        selectedElements = (
          appState.editingTextElement ? [appState.editingTextElement] : []
        ) as ExcalidrawTextElement[];
      }
      const size = selectedElements[0]?.fontSize;
      let idx: number | null = null;
      if (size && selectedElements.every((el) => el.fontSize === size)) {
        idx = findIndex(normalValues, size);
        if (idx === null) {
          idx = findIndex(fibonacciValues, size);
        }
      }
      const isExtraSmall = idx === 0;
      const isSmall = idx === 1;
      const isMedium = idx === 2;
      const isLarge = idx === 3;
      const isVeryLarge = idx === 4;
      // zsviczian - end insert

      const { isCompact } = getStylesPanelInfo(app);

      return (
        <fieldset>
          <legend>{t("labels.fontSize")}</legend>
          <div className="buttonList">
            <RadioSelection
              type="button" //zsviczian
              //group="font-size" //zsviczian
              options={[
                {
                  value: FONT_SIZES.xs,
                  text: `${t("labels.extraSmall")}\nSHIFT: zoomed, ALT/OPT: Fibonacci`, //zsviczian
                  icon: FontSizeExtraSmallIcon,
                  testId: "fontSize-extraSmall",
                  active: isExtraSmall ? true : undefined, //zsviczian
                },
                {
                  value: FONT_SIZES.sm,
                  text: `${t("labels.small")}\nSHIFT: zoomed, ALT/OPT: Fibonacci`, //zsviczian
                  icon: FontSizeSmallIcon,
                  testId: "fontSize-small",
                  active: isSmall ? true : undefined, //zsviczian
                },
                {
                  value: FONT_SIZES.md,
                  text: `${t("labels.medium")}\nSHIFT: zoomed, ALT/OPT: Fibonacci`, //zsviczian
                  icon: FontSizeMediumIcon,
                  testId: "fontSize-medium",
                  active: isMedium ? true : undefined, //zsviczian
                },
                {
                  value: FONT_SIZES.lg,
                  text: `${t("labels.large")}\nSHIFT: zoomed, ALT/OPT: Fibonacci`, //zsviczian
                  icon: FontSizeLargeIcon,
                  testId: "fontSize-large",
                  active: isLarge ? true : undefined, //zsviczian
                },
                {
                  value: FONT_SIZES.xl,
                  text: `${t(
                    "labels.veryLarge",
                  )}\nSHIFT: zoomed, ALT/OPT: Fibonacci`, //zsviczian
                  icon: FontSizeExtraLargeIcon,
                  testId: "fontSize-veryLarge",
                  active: isVeryLarge ? true : undefined, //zsviczian
                },
              ]}
              value={getFormValue(
                elements,
                app,
                (element) => {
                  const elementsMap = app.scene.getNonDeletedElementsMap();
                  if (isTextElement(element)) {
                    return getBaseFontSize(element, elementsMap);
                  }
                  const boundTextElement = getBoundTextElement(
                    element,
                    elementsMap,
                  );
                  if (boundTextElement) {
                    return getBaseFontSize(boundTextElement, elementsMap);
                  }
                  return null;
                },
                (element) =>
                  isTextElement(element) ||
                  getBoundTextElement(
                    element,
                    app.scene.getNonDeletedElementsMap(),
                  ) !== null,
                (hasSelection) =>
                  hasSelection
                    ? null
                    : appState.currentItemFontSize || DEFAULT_FONT_SIZE,
              )}
              //zsviczian onClick
              onClick={(
                value: number,
                event: React.MouseEvent<HTMLButtonElement, MouseEvent>,
              ) => {
                scaleFontSize = event.shiftKey;
                useFibonacci = event.altKey;
                withCaretPositionPreservation(
                  () => updateData(getFontSize(value, appState.zoom.value)),
                  isCompact,
                  !!appState.editingTextElement,
                  data?.onPreventClose,
                );
              }}
              /* onChange={(value) => {
                withCaretPositionPreservation(
                  () => updateData(value),
                  isCompact,
                  !!appState.editingTextElement,
                  data?.onPreventClose,
                );
              }}*/ //zsviczian
            />
          </div>
        </fieldset>
      );
    },
  }
);

const isSomeTextSelected = (
  appState: Pick<AppState, "selectedElementIds">,
  app: AppClassProperties,
) =>
  app.scene
    .getSelectedElements({
      selectedElementIds: appState.selectedElementIds,
      includeBoundTextElement: true,
    })
    .some(isTextElement);

export const actionDecreaseFontSize = register({
  name: "decreaseFontSize",
  label: "labels.decreaseFontSize",
  icon: fontSizeIcon,
  trackEvent: false,
  predicate: (elements, appState, _, app) => isSomeTextSelected(appState, app),
  perform: (elements, appState, value, app) => {
    return changeFontSize(elements, appState, app, (element) =>
      Math.round(
        // get previous value before relative increase (doesn't work fully
        // due to rounding and float precision issues)
        (1 / (1 + FONT_SIZE_RELATIVE_INCREASE_STEP)) *
          getBaseFontSize(element, app.scene.getNonDeletedElementsMap()),
      ),
    );
  },
  keyTest: (event) => {
    return (
      event[KEYS.CTRL_OR_CMD] &&
      event.shiftKey &&
      // KEYS.COMMA needed for MacOS
      (event.key === KEYS.CHEVRON_LEFT || event.key === KEYS.COMMA)
    );
  },
});

export const actionIncreaseFontSize = register({
  name: "increaseFontSize",
  label: "labels.increaseFontSize",
  icon: fontSizeIcon,
  trackEvent: false,
  predicate: (elements, appState, _, app) => isSomeTextSelected(appState, app),
  perform: (elements, appState, value, app) => {
    return changeFontSize(elements, appState, app, (element) =>
      Math.round(
        getBaseFontSize(element, app.scene.getNonDeletedElementsMap()) *
          (1 + FONT_SIZE_RELATIVE_INCREASE_STEP),
      ),
    );
  },
  keyTest: (event) => {
    return (
      event[KEYS.CTRL_OR_CMD] &&
      event.shiftKey &&
      // KEYS.PERIOD needed for MacOS
      (event.key === KEYS.CHEVRON_RIGHT || event.key === KEYS.PERIOD)
    );
  },
});

type ChangeFontFamilyData = Partial<
  Pick<
    AppState,
    | "openPopup"
    | "currentItemFontFamily"
    | "currentHoveredFontFamily"
    | "fontTopPicks"
  >
> & {
  /** cache of selected & editing elements populated on opened popup */
  cachedElements?: ElementsMap;
  /** flag to reset all elements to their cached versions  */
  resetAll?: true;
  /** flag to reset all containers to their cached versions */
  resetContainers?: true;
  /**
   * re-snapshots the cache from the scene, once the elements have settled -
   * called again after an async font load, whose redraw lands after the action.
   *
   * `activeHoveredFontFamily` is for callers knowing the hover state better
   * than the (asynchronously committed) app state does.
   */
  refreshCache?: (activeHoveredFontFamily?: FontFamily | null) => void;
};

/**
 * What a font preview changes: the font of a text, and the layout which
 * follows from it - of the text, and of its container. See
 * `redrawTextBoundingBox`; a sticky note also fits its label's font size and
 * keeps a base height.
 */
const FONT_PREVIEW_GEOMETRY_KEYS = ["x", "y", "width", "height"] as const;
const FONT_PREVIEW_CONTAINER_KEYS = [
  ...FONT_PREVIEW_GEOMETRY_KEYS,
  "baseHeight",
] as const;
const FONT_PREVIEW_FONT_KEYS = ["fontFamily", "lineHeight"] as const;
const FONT_PREVIEW_TEXT_KEYS = [
  ...FONT_PREVIEW_FONT_KEYS,
  "text",
  "fontSize",
  "baseFontSize",
  ...FONT_PREVIEW_GEOMETRY_KEYS,
] as const;

/**
 * The cached values of the properties a font preview has changed. Taking a
 * preview back restores these and nothing else: the rest of the element may
 * have been changed meanwhile by someone else (a collaborator), for real.
 */
const getFontPreviewRevert = <T extends ExcalidrawElement>(
  element: T,
  cachedElement: ExcalidrawElement,
  keys: readonly string[],
) => {
  const current = element as Record<string, unknown>;
  const cached = cachedElement as Record<string, unknown>;
  const update: Record<string, unknown> = {};
  for (const key of keys) {
    if (key in cached && current[key] !== cached[key]) {
      update[key] = cached[key];
    }
  }
  return Object.keys(update).length ? (update as ElementUpdate<T>) : null;
};

export const actionChangeFontFamily = register<{
  currentItemFontFamily: any;
  currentHoveredFontFamily: any;
}>({
  name: "changeFontFamily",
  label: "labels.fontFamily",
  trackEvent: false,
  perform: (elements, appState, value, app) => {
    const {
      cachedElements,
      resetAll,
      resetContainers,
      refreshCache,
      ...nextAppState
    } = value as ChangeFontFamilyData;

    if (resetAll) {
      const resetAppState = { ...appState, ...nextAppState };

      // Only a live preview has something to take back. Without one (the
      // picker got opened and closed, or the hover was reverted already) the
      // elements are left alone: whatever changed since they were cached
      // wasn't ours, and a restore would also be a newer version of each
      if (appState.currentHoveredFontFamily == null) {
        return {
          appState: resetAppState,
          captureUpdate: CaptureUpdateAction.NEVER,
        };
      }

      // a preview touches texts and their containers - whatever else is
      // selected along with them (and so cached) isn't ours to restore
      const containerIds = new Set<string>();
      for (const cachedElement of cachedElements?.values() ?? []) {
        if (isTextElement(cachedElement) && cachedElement.containerId) {
          containerIds.add(cachedElement.containerId);
        }
      }

      // By id, not selection - a click outside the picker may have cleared it.
      // A deleted one stays so, i.e. when deleted by a collaborator meanwhile.
      // What gets restored is a newer version, or collab never syncs it
      const nextElements = elements.map((element) => {
        const cachedElement = cachedElements?.get(element.id);
        if (
          !cachedElement ||
          element.isDeleted ||
          (!isTextElement(element) && !containerIds.has(element.id))
        ) {
          return element;
        }

        if (
          isTextElement(element) &&
          isTextElement(cachedElement) &&
          element.originalText !== cachedElement.originalText
        ) {
          // edited during the preview: the cached wrapping and geometry are
          // another text's, so only the font goes back, and it's laid out anew
          const update = getFontPreviewRevert(
            element,
            cachedElement,
            FONT_PREVIEW_FONT_KEYS,
          );
          if (!update) {
            return element;
          }
          const nextElement = newElementWith(element, update);
          redrawTextBoundingBox(
            nextElement,
            app.scene.getContainerElement(element),
            app.scene,
            app.renderEnvironment,
          );
          return nextElement;
        }

        const update = getFontPreviewRevert(
          element,
          cachedElement,
          isTextElement(element)
            ? FONT_PREVIEW_TEXT_KEYS
            : FONT_PREVIEW_CONTAINER_KEYS,
        );
        return update ? newElementWith(element, update) : element;
      });

      return {
        elements: nextElements,
        appState: resetAppState,
        captureUpdate: CaptureUpdateAction.NEVER,
      };
    }

    invariant(value, "actionChangeFontFamily: value must be defined");

    const { currentItemFontFamily, currentHoveredFontFamily } = value;

    let nextCaptureUpdateAction: CaptureUpdateActionType =
      CaptureUpdateAction.EVENTUALLY;
    let nextFontFamily: FontFamily | undefined;
    let skipOnHoverRender = false;

    if (currentItemFontFamily) {
      nextFontFamily = currentItemFontFamily;
      nextCaptureUpdateAction = CaptureUpdateAction.IMMEDIATELY;
    } else if (currentHoveredFontFamily) {
      nextFontFamily = currentHoveredFontFamily;
      nextCaptureUpdateAction = CaptureUpdateAction.EVENTUALLY;

      const selectedTextElements = getSelectedElements(elements, appState, {
        includeBoundTextElement: true,
      }).filter((element) => isTextElement(element));

      // skip on hover re-render for more than 200 text elements or for text element with more than 5000 chars combined
      if (selectedTextElements.length > 200) {
        skipOnHoverRender = true;
      } else {
        let i = 0;
        let textLengthAccumulator = 0;

        while (
          i < selectedTextElements.length &&
          textLengthAccumulator < 5000
        ) {
          const textElement = selectedTextElements[i] as ExcalidrawTextElement;
          textLengthAccumulator += textElement?.originalText.length || 0;
          i++;
        }

        if (textLengthAccumulator > 5000) {
          skipOnHoverRender = true;
        }
      }
    }

    const result = {
      appState: {
        ...appState,
        ...nextAppState,
      },
      captureUpdate: nextCaptureUpdateAction,
    };

    if (nextFontFamily && !skipOnHoverRender) {
      const elementContainerMapping = new Map<
        ExcalidrawTextElement,
        ExcalidrawElement | null
      >();
      let uniqueChars = new Set<string>();
      let skipFontFaceCheck = false;

      // skip `document.fonts.check` on hover, if at least one font face of the
      // family has loaded, as it's super slow (could result in slightly
      // different bbox, which is fine)
      if (
        currentHoveredFontFamily &&
        app.fonts.instance.isFamilyLoaded(nextFontFamily)
      ) {
        skipFontFaceCheck = true;
      }

      // a custom family only has metrics once resolved - substituting the
      // fallback's line height would bake a wrong value in permanently, so
      // it's converged once the family is in (`repairTextOnFontLoad` below)
      const hasFontMetrics =
        !nextFontFamily || isFontMetadataAvailable(nextFontFamily);

      // following causes re-render so make sure we changed the family
      // otherwise it could cause unexpected issues, such as preventing opening the popover when in wysiwyg
      Object.assign(result, {
        elements: changeProperty(
          elements,
          appState,
          (oldElement) => {
            if (
              isTextElement(oldElement) &&
              (oldElement.fontFamily !== nextFontFamily ||
                currentItemFontFamily) // force update on selection
            ) {
              const newElement: ExcalidrawTextElement = newElementWith(
                oldElement,
                {
                  fontFamily: nextFontFamily,
                  ...(hasFontMetrics
                    ? { lineHeight: getLineHeight(nextFontFamily!) }
                    : null),
                },
              );

              const cachedContainer = cachedElements?.get(
                oldElement.containerId || "",
              );

              const container = app.scene.getContainerElement(oldElement);

              if (resetContainers && container && cachedContainer) {
                // back to the size it had before the previews, so that it
                // doesn't keep the largest one's
                const update = getFontPreviewRevert(
                  container,
                  cachedContainer,
                  FONT_PREVIEW_CONTAINER_KEYS,
                );
                if (update) {
                  app.scene.mutateElement(container, update);
                }
              }

              if (!skipFontFaceCheck) {
                uniqueChars = new Set([
                  ...uniqueChars,
                  ...Array.from(newElement.originalText),
                ]);
              }

              elementContainerMapping.set(newElement, container);

              return newElement;
            }

            return oldElement;
          },
          true,
        ),
      });

      if (!hasFontMetrics) {
        // switched before the family resolved - the line height and the
        // dimensions come out right only once it has
        app.fonts.repairTextOnFontLoad(
          Array.from(elementContainerMapping.keys()),
        );
      }

      // size is irrelevant, but necessary
      const fontString = `10px ${getFontFamilyString({
        fontFamily: nextFontFamily,
      })}`;
      // a family committed with no text selected still needs loading - an
      // empty string makes `check` pass vacuously, so probe with a glyph
      const chars = Array.from(uniqueChars.values()).join() || " ";
      const fontFaceSet = (app.props.ownerDocument ?? document).fonts;

      if (!currentHoveredFontFamily) {
        // picking a font again is how one whose file failed to download is
        // retried - its faces would fail the load below for good otherwise
        app.fonts.instance.retryFailedFontFaces(nextFontFamily);
      }

      // WARN: `check()` can only be trusted when it says "unloaded" - Chrome
      // reports any family whose name matches an *installed* system font as
      // loaded, even with its web faces unloaded (i.e. anyone with Excalifont
      // installed). A pass still gets the synchronous redraw below, but the
      // faces get loaded regardless, repairing it if `check()` was wrong
      const isLoaded =
        skipFontFaceCheck || fontFaceSet.check(fontString, chars);
      const loadedFacesBefore =
        isLoaded && !skipFontFaceCheck
          ? new Set(
              Array.from(fontFaceSet).filter(
                (fontFace) => fontFace.status === "loaded",
              ),
            )
          : null;

      if (isLoaded) {
        // we either skip the check (have at least one font face loaded) or do the check and find out all the font faces have loaded
        for (const [element, container] of elementContainerMapping) {
          // trigger synchronous redraw
          redrawTextBoundingBox(
            element,
            container,
            app.scene,
            app.renderEnvironment,
          );
        }
      }

      if (!skipFontFaceCheck) {
        // load all font faces for the given chars and redraw elements once our font faces loaded
        fontFaceSet
          .load(fontString, chars)
          .then((fontFaces) => {
            // `check()` was right - the synchronous redraw above measured
            // with the real faces already
            if (
              loadedFacesBefore &&
              fontFaces.every((fontFace) => loadedFacesBefore.has(fontFace))
            ) {
              return;
            }

            if (elementContainerMapping.size) {
              const redraw = () => {
                for (const [element, container] of elementContainerMapping) {
                  // use latest element state to ensure we don't have closure over an old instance in order to avoid possible race conditions (i.e. font faces load out-of-order while rapidly switching fonts)
                  const latestElement = app.scene.getElement(element.id);
                  const latestContainer = container
                    ? app.scene.getElement(container.id)
                    : null;

                  if (
                    latestElement &&
                    isTextElement(latestElement) &&
                    latestElement.fontFamily === nextFontFamily
                  ) {
                    // trigger async redraw
                    redrawTextBoundingBox(
                      latestElement,
                      latestContainer,
                      app.scene,
                      app.renderEnvironment,
                    );
                  }
                }
              };

              if (app.state.currentHoveredFontFamily != null) {
                // Still a preview: laid out again as part of it, uncaptured
                // like the hover which made it. As a repair it would wait
                // for the hover to end (see `AppFonts.isGestureInFlight`),
                // the preview keeping the fallback font's layout meanwhile
                redraw();
              } else {
                app.fonts.instance.runSceneRepair(redraw);
              }
            }

            // trigger update once we've mutated all the elements, which also updates our cache
            app.fonts.instance.onLoaded(fontFaces);

            // the redraw above happened after the action was applied, so the cache
            // still holds the pre-redraw (fallback font) dimensions - re-snapshot it
            refreshCache?.();
          })
          .catch((error) => {
            // `load` rejects when any matched face fails to fetch - routine
            // for custom families on host-resolver URLs, and it must not
            // escape into the host page as an unhandled rejection
            console.error(`Failed to load font "${fontString}"`, error);
          });
      }
    }

    return result;
  },
  PanelComponent: ({ elements, appState, app, updateData }) => {
    const cachedElementsRef = useRef<ElementsMap>(new Map());
    const prevSelectedFontFamilyRef = useRef<FontFamily | null>(null);
    // relying on state batching as multiple `FontPicker` handlers could be called in rapid succession and we want to combine them
    const [batchedData, setBatchedData] = useState<ChangeFontFamilyData>({});
    const isUnmounted = useRef(true);
    const pendingRefreshRef = useRef(false);
    /** a hover preview is applied to the scene, and not taken back yet */
    const isPreviewAppliedRef = useRef(false);

    const refreshCachedElements = useCallback(
      (activeHoveredFontFamily?: FontFamily | null) => {
        if (isUnmounted.current) {
          return;
        }

        // a live hover mutation must not leak into the snapshot: a font load
        // settling mid-preview would make the later hover-leave reset
        // "restore" the merely-hovered family permanently. Defer to the
        // batched-data effect below, which runs once the hover clears.
        // Committed app state lags the action by a React batch, so it's only
        // a fallback for callers not passing the hover state
        const hovered =
          activeHoveredFontFamily !== undefined
            ? activeHoveredFontFamily
            : app.state.currentHoveredFontFamily;
        if (hovered != null) {
          pendingRefreshRef.current = true;
          return;
        }

        for (const id of cachedElementsRef.current.keys()) {
          const element = app.scene.getElement(id);
          if (element) {
            cachedElementsRef.current.set(
              id,
              newElementWith(element, {}, true),
            );
          }
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
      },
      [app],
    );

    const selectedFontFamily = useMemo(() => {
      const getFontFamily = (
        elementsArray: readonly ExcalidrawElement[],
        elementsMap: ElementsMap,
      ) =>
        getFormValue(
          elementsArray,
          app,
          (element) => {
            if (isTextElement(element)) {
              return element.fontFamily;
            }
            const boundTextElement = getBoundTextElement(element, elementsMap);
            if (boundTextElement) {
              return boundTextElement.fontFamily;
            }
            return null;
          },
          (element) =>
            isTextElement(element) ||
            getBoundTextElement(element, elementsMap) !== null,
          (hasSelection) =>
            hasSelection
              ? null
              : appState.currentItemFontFamily || DEFAULT_FONT_FAMILY,
        );

      if (batchedData.currentItemFontFamily) {
        return batchedData.currentItemFontFamily;
      }

      // popup opened, use cached elements
      if (
        batchedData.openPopup === "fontFamily" &&
        appState.openPopup === "fontFamily"
      ) {
        return getFontFamily(
          Array.from(cachedElementsRef.current?.values() ?? []),
          cachedElementsRef.current,
        );
      }

      // popup closed, use all elements
      if (!batchedData.openPopup && appState.openPopup !== "fontFamily") {
        return getFontFamily(elements, app.scene.getNonDeletedElementsMap());
      }

      // popup props are not in sync, hence we are in the middle of an update, so keeping the previous value we've had
      return prevSelectedFontFamilyRef.current;
    }, [
      batchedData.openPopup,
      batchedData.currentItemFontFamily,
      appState,
      elements,
      app,
    ]);

    useEffect(() => {
      prevSelectedFontFamilyRef.current = selectedFontFamily;
    }, [selectedFontFamily]);

    useEffect(() => {
      if (Object.keys(batchedData).length) {
        let data = batchedData;
        if (batchedData.resetAll || batchedData.currentItemFontFamily) {
          isPreviewAppliedRef.current = false;
        } else if (
          batchedData.currentHoveredFontFamily &&
          !isPreviewAppliedRef.current
        ) {
          // A preview starts here. What it's taken back to is the scene as
          // it is now, not as it was when the picker opened - it may have
          // been open for a while, with collaborators at work
          isPreviewAppliedRef.current = true;
          refreshCachedElements(null);
          data = {
            ...batchedData,
            cachedElements: new Map(cachedElementsRef.current),
          };
        }
        updateData(data);
        // the async font load path re-runs this from within the action once it
        // settles. Hover is passed explicitly - committed app state still
        // holds the pre-action value here
        batchedData.refreshCache?.(
          batchedData.currentHoveredFontFamily ?? null,
        );

        // a refresh deferred while a hover preview was live (see
        // `refreshCachedElements`) runs now that it cleared: the hover-leave
        // reset just restored pre-load geometry, so redraw with the (by now
        // loaded) faces first, then re-snapshot
        if (
          pendingRefreshRef.current &&
          batchedData.currentHoveredFontFamily === null
        ) {
          pendingRefreshRef.current = false;

          if (cachedElementsRef.current.size) {
            // keep the repair out of the next action's undo delta. NOT via
            // `runSceneRepair`: a hover-clear can't coincide with a gesture,
            // and the re-snapshot below must follow synchronously
            app.fonts.instance.onBeforeSceneMutation();

            for (const id of cachedElementsRef.current.keys()) {
              const element = app.scene.getElement(id);
              if (element && isTextElement(element)) {
                redrawTextBoundingBox(
                  element,
                  app.scene.getContainerElement(element),
                  app.scene,
                  app.renderEnvironment,
                );
              }
            }
          }

          refreshCachedElements(null);
        }

        // reset the data after we've used the data
        setBatchedData({});
      }
      // call update only on internal state changes
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [batchedData]);

    useEffect(() => {
      isUnmounted.current = false;

      return () => {
        isUnmounted.current = true;
      };
    }, []);

    const getResetData = (): ChangeFontFamilyData => ({
      currentHoveredFontFamily: null,
      cachedElements: new Map(cachedElementsRef.current),
      resetAll: true,
    });

    const updateDataRef = useRef(updateData);
    updateDataRef.current = updateData;
    const isOpened = appState.openPopup === "fontFamily";

    // the cache lives while the popup is open - `onPopupChange(false)` also
    // fires when it stays open (i.e. StrictMode, compact mode refocusing the
    // editor). A close from outside the picker may unmount us before batched
    // data applies, so revert a live preview right away
    useEffect(() => {
      if (!isOpened) {
        return;
      }
      const cachedElements = cachedElementsRef.current;
      return () => {
        isPreviewAppliedRef.current = false;
        if (cachedElements.size && app.state.currentHoveredFontFamily) {
          updateDataRef.current(getResetData());
          // a batched reset would only repeat this
          setBatchedData({});
        }
        cachedElements.clear();
      };
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [isOpened, app]);

    return (
      <>
        {isFullPanelMode(app) && ( //zsviczian
          <legend>{t("labels.fontFamily")}</legend>
        )}
        <FontPicker
          isOpened={isOpened}
          selectedFontFamily={selectedFontFamily}
          hoveredFontFamily={appState.currentHoveredFontFamily}
          topPicks={appState.fontTopPicks}
          compactMode={!isFullPanelMode(app) /*zsviczian*/}
          onTopPicksChange={(fontTopPicks) => updateData({ fontTopPicks })}
          onSelect={(fontFamily, { keepOpen } = {}) => {
            // caret preservation is owned by the picker (`useFontResolution`'s
            // `select`) - wrapping again here would schedule a competing
            // restore
            setBatchedData({
              openPopup: keepOpen ? "fontFamily" : null,
              currentHoveredFontFamily: null,
              currentItemFontFamily: fontFamily,
              refreshCache: keepOpen ? refreshCachedElements : undefined,
            });

            if (!keepOpen) {
              // defensive clear so immediate close won't abuse the cached elements
              cachedElementsRef.current.clear();
            }
          }}
          onHover={(fontFamily) => {
            setBatchedData({
              currentHoveredFontFamily: fontFamily,
              cachedElements: new Map(cachedElementsRef.current),
              resetContainers: true,
            });
          }}
          onLeave={() => {
            setBatchedData(getResetData());
          }}
          onPopupChange={(open) => {
            // WARN: read state through the stable `app` handle, never the
            // render-scoped `appState`/`elements` props - `FontPicker`'s memo
            // skips re-renders, so this closure may be from an older render
            // than the state it must act on
            if (open) {
              // open, populate the cache from scratch
              cachedElementsRef.current.clear();

              const { editingTextElement } = app.state;

              // still check type to be safe
              if (editingTextElement?.type === "text") {
                // retrieve the latest version from the scene, as `editingTextElement` isn't mutated
                const latesteditingTextElement = app.scene.getElement(
                  editingTextElement.id,
                );

                // inside the wysiwyg editor
                cachedElementsRef.current.set(
                  editingTextElement.id,
                  newElementWith(
                    latesteditingTextElement || editingTextElement,
                    {},
                    true,
                  ),
                );
              } else {
                const selectedElements = getSelectedElements(
                  app.scene.getNonDeletedElements(),
                  app.state,
                  {
                    includeBoundTextElement: true,
                  },
                );

                for (const element of selectedElements) {
                  cachedElementsRef.current.set(
                    element.id,
                    newElementWith(element, {}, true),
                  );
                }
              }

              setBatchedData((data) => ({
                ...data,
                openPopup: "fontFamily",
              }));
            } else {
              setBatchedData(getResetData());

              // Refocus text editor when font picker closes if we were editing text
              if (
                getStylesPanelInfo(app).isCompact &&
                app.state.editingTextElement
              ) {
                restoreCaretPosition(null, app.ownerDocument); // Just refocus without saved position
              }
            }
          }}
        />
      </>
    );
  },
});

export const actionChangeTextAlign = register<TextAlign>({
  name: "changeTextAlign",
  label: "Change text alignment",
  trackEvent: false,
  perform: (elements, appState, value, app) => {
    return {
      elements: changeProperty(
        elements,
        appState,
        (oldElement) => {
          if (isTextElement(oldElement)) {
            const newElement: ExcalidrawTextElement = newElementWith(
              oldElement,
              { textAlign: value },
            );
            redrawTextBoundingBox(
              newElement,
              app.scene.getContainerElement(oldElement),
              app.scene,
              app.renderEnvironment,
            );
            return newElement;
          }

          return oldElement;
        },
        true,
      ),
      appState: {
        ...appState,
        currentItemTextAlign: value,
      },
      captureUpdate: CaptureUpdateAction.IMMEDIATELY,
    };
  },
  PanelComponent: ({ elements, appState, updateData, app, data }) => {
    const elementsMap = app.scene.getNonDeletedElementsMap();
    const { isCompact } = getStylesPanelInfo(app);

    return (
      <fieldset>
        <legend>{t("labels.textAlign")}</legend>
        <div className="buttonList">
          <RadioSelection<TextAlign | false>
            group="text-align"
            options={[
              {
                value: "left",
                text: t("labels.left"),
                icon: TextAlignLeftIcon,
                testId: "align-left",
              },
              {
                value: "center",
                text: t("labels.center"),
                icon: TextAlignCenterIcon,
                testId: "align-horizontal-center",
              },
              {
                value: "right",
                text: t("labels.right"),
                icon: TextAlignRightIcon,
                testId: "align-right",
              },
            ]}
            value={getFormValue(
              elements,
              app,
              (element) => {
                if (isTextElement(element)) {
                  return element.textAlign;
                }
                const boundTextElement = getBoundTextElement(
                  element,
                  elementsMap,
                );
                if (boundTextElement) {
                  return boundTextElement.textAlign;
                }
                return null;
              },
              (element) =>
                isTextElement(element) ||
                getBoundTextElement(element, elementsMap) !== null,
              (hasSelection) =>
                hasSelection ? null : appState.currentItemTextAlign,
            )}
            onChange={(value) => {
              withCaretPositionPreservation(
                () => updateData(value),
                isCompact,
                !!appState.editingTextElement,
                data?.onPreventClose,
              );
            }}
          />
        </div>
      </fieldset>
    );
  },
});

export const actionChangeVerticalAlign = register<VerticalAlign>({
  name: "changeVerticalAlign",
  label: "Change vertical alignment",
  trackEvent: { category: "element" },
  perform: (elements, appState, value, app) => {
    return {
      elements: changeProperty(
        elements,
        appState,
        (oldElement) => {
          if (isTextElement(oldElement)) {
            const newElement: ExcalidrawTextElement = newElementWith(
              oldElement,
              { verticalAlign: value },
            );

            redrawTextBoundingBox(
              newElement,
              app.scene.getContainerElement(oldElement),
              app.scene,
              app.renderEnvironment,
            );
            return newElement;
          }

          return oldElement;
        },
        true,
      ),
      appState: {
        ...appState,
      },
      captureUpdate: CaptureUpdateAction.IMMEDIATELY,
    };
  },
  PanelComponent: ({ elements, appState, updateData, app, data }) => {
    const { isCompact } = getStylesPanelInfo(app);
    return (
      <fieldset>
        <div className="buttonList">
          <RadioSelection<VerticalAlign | false>
            group="text-align"
            options={[
              {
                value: VERTICAL_ALIGN.TOP,
                text: t("labels.alignTop"),
                icon: <TextAlignTopIcon theme={appState.theme} />,
                testId: "align-top",
              },
              {
                value: VERTICAL_ALIGN.MIDDLE,
                text: t("labels.centerVertically"),
                icon: <TextAlignMiddleIcon theme={appState.theme} />,
                testId: "align-middle",
              },
              {
                value: VERTICAL_ALIGN.BOTTOM,
                text: t("labels.alignBottom"),
                icon: <TextAlignBottomIcon theme={appState.theme} />,
                testId: "align-bottom",
              },
            ]}
            value={getFormValue(
              elements,
              app,
              (element) => {
                if (isTextElement(element) && element.containerId) {
                  return element.verticalAlign;
                }
                const boundTextElement = getBoundTextElement(
                  element,
                  app.scene.getNonDeletedElementsMap(),
                );
                if (boundTextElement) {
                  return boundTextElement.verticalAlign;
                }
                return null;
              },
              (element) =>
                isTextElement(element) ||
                getBoundTextElement(
                  element,
                  app.scene.getNonDeletedElementsMap(),
                ) !== null,
              (hasSelection) => (hasSelection ? null : VERTICAL_ALIGN.MIDDLE),
            )}
            onChange={(value) => {
              withCaretPositionPreservation(
                () => updateData(value),
                isCompact,
                !!appState.editingTextElement,
                data?.onPreventClose,
              );
            }}
          />
        </div>
      </fieldset>
    );
  },
});

export const actionChangeRoundness = register<"sharp" | "round">({
  name: "changeRoundness",
  label: "Change edge roundness",
  trackEvent: false,
  perform: (elements, appState, value) => {
    return {
      elements: changeProperty(elements, appState, (el) => {
        if (isElbowArrow(el)) {
          return el;
        }

        const nextElement = newElementWith(el, {
          roundness:
            value === "round"
              ? {
                  type: isUsingAdaptiveRadius(el.type)
                    ? ROUNDNESS.ADAPTIVE_RADIUS
                    : ROUNDNESS.PROPORTIONAL_RADIUS,
                }
              : null,
        });

        return nextElement;
      }),
      appState: {
        ...appState,
        currentItemRoundness: value,
      },
      captureUpdate: CaptureUpdateAction.IMMEDIATELY,
    };
  },
  PanelComponent: ({ elements, appState, updateData, app, renderAction }) => {
    const targetElements = getTargetElements(
      getNonDeletedElements(elements),
      appState,
    );

    const hasLegacyRoundness = targetElements.some(
      (el) => el.roundness?.type === ROUNDNESS.LEGACY,
    );

    return (
      <fieldset>
        <legend>{t("labels.edges")}</legend>
        <div className="buttonList">
          <RadioSelection
            group="edges"
            options={[
              {
                value: "sharp",
                text: t("labels.sharp"),
                icon: EdgeSharpIcon,
              },
              {
                value: "round",
                text: t("labels.round"),
                icon: EdgeRoundIcon,
              },
            ]}
            value={getFormValue(
              elements,
              app,
              (element) =>
                hasLegacyRoundness
                  ? null
                  : element.roundness
                  ? "round"
                  : "sharp",
              (element) =>
                !isArrowElement(element) && element.hasOwnProperty("roundness"),
              (hasSelection) =>
                hasSelection ? null : appState.currentItemRoundness,
            )}
            onChange={(value) => updateData(value)}
          />
          {renderAction("togglePolygon")}
        </div>
      </fieldset>
    );
  },
});

const getArrowheadOptions = (flip: boolean) => {
  return {
    visibleSections: [
      {
        name: "default",
        options: [
          {
            value: null,
            text: t("labels.arrowhead_none"),
            keyBinding: "q",
            icon: <ArrowheadNoneIcon flip={flip} />,
          },
          {
            value: "arrow",
            text: t("labels.arrowhead_arrow"),
            keyBinding: "w",
            icon: <ArrowheadArrowIcon flip={flip} />,
          },
          {
            value: "triangle",
            text: t("labels.arrowhead_triangle"),
            icon: <ArrowheadTriangleIcon flip={flip} />,
            keyBinding: "e",
          },
          {
            value: "triangle_outline",
            text: t("labels.arrowhead_triangle_outline"),
            icon: <ArrowheadTriangleOutlineIcon flip={flip} />,
            keyBinding: "r",
          },
        ],
      },
    ],
    hiddenSections: [
      {
        name: "default",
        options: [
          {
            value: "circle",
            text: t("labels.arrowhead_circle"),
            keyBinding: "a",
            icon: <ArrowheadCircleIcon flip={flip} />,
          },
          {
            value: "circle_outline",
            text: t("labels.arrowhead_circle_outline"),
            keyBinding: "s",
            icon: <ArrowheadCircleOutlineIcon flip={flip} />,
          },
          {
            value: "diamond",
            text: t("labels.arrowhead_diamond"),
            icon: <ArrowheadDiamondIcon flip={flip} />,
            keyBinding: "d",
          },
          {
            value: "diamond_outline",
            text: t("labels.arrowhead_diamond_outline"),
            icon: <ArrowheadDiamondOutlineIcon flip={flip} />,
            keyBinding: "f",
          },
          {
            value: "bar",
            text: t("labels.arrowhead_bar"),
            keyBinding: "z",
            icon: <ArrowheadBarIcon flip={flip} />,
          },
        ],
      },
      {
        name: t("labels.cardinality"),
        options: [
          {
            value: "cardinality_one",
            text: t("labels.arrowhead_cardinality_one"),
            icon: <ArrowheadCardinalityOneIcon flip={flip} />,
            keyBinding: "x",
          },
          {
            value: "cardinality_many",
            text: t("labels.arrowhead_cardinality_many"),
            icon: <ArrowheadCardinalityManyIcon flip={flip} />,
            keyBinding: "c",
          },
          {
            value: "cardinality_one_or_many",
            text: t("labels.arrowhead_cardinality_one_or_many"),
            icon: <ArrowheadCardinalityOneOrManyIcon flip={flip} />,
            keyBinding: "v",
          },
          {
            value: "cardinality_exactly_one",
            text: t("labels.arrowhead_cardinality_exactly_one"),
            icon: <ArrowheadCardinalityExactlyOneIcon flip={flip} />,
            keyBinding: null,
          },
          {
            value: "cardinality_zero_or_one",
            text: t("labels.arrowhead_cardinality_zero_or_one"),
            icon: <ArrowheadCardinalityZeroOrOneIcon flip={flip} />,
            keyBinding: null,
          },
          {
            value: "cardinality_zero_or_many",
            text: t("labels.arrowhead_cardinality_zero_or_many"),
            icon: <ArrowheadCardinalityZeroOrManyIcon flip={flip} />,
            keyBinding: null,
          },
        ],
      },
    ],
  } as const;
};

export const actionChangeArrowhead = register<{
  position: "start" | "end";
  type: Arrowhead;
}>({
  name: "changeArrowhead",
  label: "Change arrowheads",
  trackEvent: false,
  perform: (elements, appState, value, app) => {
    invariant(value, "actionChangeArrowhead: value must be defined");

    return {
      elements: changeProperty(elements, appState, (el) => {
        if (isLinearElement(el)) {
          const { position, type } = value;

          const element: ExcalidrawLinearElement = newElementWith(
            el,
            position === "start"
              ? { startArrowhead: type }
              : { endArrowhead: type },
          );
          return isElbowArrow(element)
            ? newElementWith(
                element,
                updateElbowArrowRoute(
                  element,
                  app.scene.getNonDeletedElementsMap(),
                ),
              )
            : element;
        }

        return el;
      }),
      appState: {
        ...appState,
        [value.position === "start"
          ? "currentItemStartArrowhead"
          : "currentItemEndArrowhead"]: value.type,
      },
      captureUpdate: CaptureUpdateAction.IMMEDIATELY,
    };
  },
  PanelComponent: ({ elements, appState, updateData, app }) => {
    const isRTL = getLanguage().rtl;
    const startArrowheadOptions = useMemo(
      () => getArrowheadOptions(!isRTL),
      [isRTL],
    );
    const endArrowheadOptions = useMemo(
      () => getArrowheadOptions(!!isRTL),
      [isRTL],
    );

    return (
      <fieldset>
        <legend>{t("labels.arrowheads")}</legend>
        <div className="iconSelectList buttonList">
          <IconPicker
            visibleSections={startArrowheadOptions.visibleSections}
            hiddenSections={startArrowheadOptions.hiddenSections}
            label="arrowhead_start"
            value={getFormValue<Arrowhead | null>(
              elements,
              app,
              (element) =>
                isLinearElement(element) && canHaveArrowheads(element.type)
                  ? getArrowheadForPicker(element.startArrowhead)
                  : appState.currentItemStartArrowhead,
              true,
              (hasSelection) =>
                hasSelection ? null : appState.currentItemStartArrowhead,
            )}
            onChange={(value) => updateData({ position: "start", type: value })}
          />
          <IconPicker
            visibleSections={endArrowheadOptions.visibleSections}
            hiddenSections={endArrowheadOptions.hiddenSections}
            label="arrowhead_end"
            value={getFormValue<Arrowhead | null>(
              elements,
              app,
              (element) =>
                isLinearElement(element) && canHaveArrowheads(element.type)
                  ? getArrowheadForPicker(element.endArrowhead)
                  : appState.currentItemEndArrowhead,
              true,
              (hasSelection) =>
                hasSelection ? null : appState.currentItemEndArrowhead,
            )}
            onChange={(value) => updateData({ position: "end", type: value })}
          />
        </div>
      </fieldset>
    );
  },
});

export const actionChangeArrowProperties = register({
  name: "changeArrowProperties",
  label: "Change arrow properties",
  trackEvent: false,
  perform: (elements, appState, value, app) => {
    // This action doesn't perform any changes directly
    // It's just a container for the arrow type and arrowhead actions
    return false;
  },
  PanelComponent: ({ elements, appState, updateData, app, renderAction }) => {
    return (
      <div className="selected-shape-actions">
        {renderAction("changeArrowhead")}
        {renderAction("changeArrowType")}
      </div>
    );
  },
});

export const actionChangeArrowType = register<keyof typeof ARROW_TYPE>({
  name: "changeArrowType",
  label: "Change arrow types",
  trackEvent: false,
  perform: (elements, appState, value, app) => {
    const newElements = changeProperty(elements, appState, (el) => {
      if (!isArrowElement(el)) {
        return el;
      }
      const elementsMap = app.scene.getNonDeletedElementsMap();
      const startPoint = LinearElementEditor.getPointAtIndexGlobalCoordinates(
        el,
        0,
        elementsMap,
      );
      const endPoint = LinearElementEditor.getPointAtIndexGlobalCoordinates(
        el,
        -1,
        elementsMap,
      );
      let newElement = newElementWith(el, {
        x: value === ARROW_TYPE.elbow ? startPoint[0] : el.x,
        y: value === ARROW_TYPE.elbow ? startPoint[1] : el.y,
        roundness:
          value === ARROW_TYPE.round
            ? {
                type: ROUNDNESS.PROPORTIONAL_RADIUS,
              }
            : null,
        elbowed: value === ARROW_TYPE.elbow,
        angle: value === ARROW_TYPE.elbow ? (0 as Radians) : el.angle,
        points:
          value === ARROW_TYPE.elbow || el.elbowed
            ? [
                LinearElementEditor.pointFromAbsoluteCoords(
                  {
                    ...el,
                    x: startPoint[0],
                    y: startPoint[1],
                    angle: 0 as Radians,
                  },
                  startPoint,
                  elementsMap,
                ),
                LinearElementEditor.pointFromAbsoluteCoords(
                  {
                    ...el,
                    x: startPoint[0],
                    y: startPoint[1],
                    angle: 0 as Radians,
                  },
                  endPoint,
                  elementsMap,
                ),
              ]
            : el.points,
      });

      if (isElbowArrow(newElement)) {
        newElement.fixedSegments = null;

        const elementsMap = app.scene.getNonDeletedElementsMap();

        app.dismissLinearEditor();

        const startGlobalPoint =
          LinearElementEditor.getPointAtIndexGlobalCoordinates(
            newElement,
            0,
            elementsMap,
          );
        const endGlobalPoint =
          LinearElementEditor.getPointAtIndexGlobalCoordinates(
            newElement,
            -1,
            elementsMap,
          );
        const startElement =
          newElement.startBinding &&
          (elementsMap.get(
            newElement.startBinding.elementId,
          ) as ExcalidrawBindableElement);
        const endElement =
          newElement.endBinding &&
          (elementsMap.get(
            newElement.endBinding.elementId,
          ) as ExcalidrawBindableElement);

        // Inside bound ends keep their anchor within the element, only
        // orbiting ends are snapped to the outline
        const toElbowBinding = (
          arrow: NonDeleted<ExcalidrawElbowArrowElement>,
          binding: FixedPointBinding | null,
          bindable: ExcalidrawBindableElement | null | undefined,
          startOrEnd: "start" | "end",
        ): FixedPointBinding | null =>
          bindable && binding
            ? binding.mode === "inside"
              ? binding
              : {
                  ...binding,
                  ...calculateFixedPointForElbowArrowBinding(
                    arrow,
                    bindable,
                    startOrEnd,
                    elementsMap,
                    appState.zoom,
                    appState.isBindingEnabled,
                  ),
                }
            : null;
        const startBinding = toElbowBinding(
          newElement,
          newElement.startBinding,
          startElement,
          "start",
        );
        const endBinding = toElbowBinding(
          newElement,
          newElement.endBinding,
          endElement,
          "end",
        );

        newElement = {
          ...newElement,
          startBinding,
          endBinding,
          ...updateElbowArrowPoints(newElement, elementsMap, {
            points: [startGlobalPoint, endGlobalPoint].map(
              (p): LocalPoint =>
                pointFrom(p[0] - newElement.x, p[1] - newElement.y),
            ),
            startBinding,
            endBinding,
            fixedSegments: null,
          }),
        } as typeof newElement;
      } else {
        const elementsMap = app.scene.getNonDeletedElementsMap();
        if (newElement.startBinding) {
          const startElement = elementsMap.get(
            newElement.startBinding.elementId,
          ) as NonDeleted<ExcalidrawBindableElement>;
          if (startElement) {
            bindBindingElement(
              newElement,
              startElement,
              newElement.startBinding.mode,
              "start",
              app.scene,
              appState.zoom,
            );
          }
        }
        if (newElement.endBinding) {
          const endElement = elementsMap.get(
            newElement.endBinding.elementId,
          ) as NonDeleted<ExcalidrawBindableElement>;
          if (endElement) {
            bindBindingElement(
              newElement,
              endElement,
              newElement.endBinding.mode,
              "end",
              app.scene,
              appState.zoom,
            );
          }
        }
      }

      return newElement;
    });

    const newState = {
      ...appState,
      currentItemArrowType: value,
    };

    // Change the arrow type and update any other state settings for
    // the arrow.
    const selectedId = appState.selectedLinearElement?.elementId;
    if (selectedId) {
      const selected = newElements.find((el) => el.id === selectedId);
      if (selected) {
        newState.selectedLinearElement = new LinearElementEditor(
          selected as NonDeleted<ExcalidrawLinearElement>,
          arrayToMap(elements),
        );
      }
    }

    return {
      elements: newElements,
      appState: newState,
      captureUpdate: CaptureUpdateAction.IMMEDIATELY,
    };
  },
  PanelComponent: ({ elements, appState, updateData, app }) => {
    return (
      <fieldset>
        <legend>{t("labels.arrowtypes")}</legend>
        <div className="buttonList">
          <RadioSelection
            group="arrowtypes"
            options={[
              {
                value: ARROW_TYPE.sharp,
                text: t("labels.arrowtype_sharp"),
                icon: sharpArrowIcon,
                testId: "sharp-arrow",
              },
              {
                value: ARROW_TYPE.round,
                text: t("labels.arrowtype_round"),
                icon: roundArrowIcon,
                testId: "round-arrow",
              },
              {
                value: ARROW_TYPE.elbow,
                text: t("labels.arrowtype_elbowed"),
                icon: elbowArrowIcon,
                testId: "elbow-arrow",
              },
            ]}
            value={getFormValue(
              elements,
              app,
              (element) => {
                if (isArrowElement(element)) {
                  return element.elbowed
                    ? ARROW_TYPE.elbow
                    : element.roundness
                    ? ARROW_TYPE.round
                    : ARROW_TYPE.sharp;
                }

                return null;
              },
              (element) => isArrowElement(element),
              (hasSelection) =>
                hasSelection ? null : appState.currentItemArrowType,
            )}
            onChange={(value) => updateData(value)}
          />
        </div>
      </fieldset>
    );
  },
});

// zsviczian
export const actionToggleFrameRole = register({
  name: "toggleFrameRole",
  label: "labels.toggleFrameRole",
  icon: markerFrameIcon,
  trackEvent: { category: "element" },
  perform: (elements, appState, value, app) => {
    const selected = getSelectedElements(elements, appState);
    const frames = selected.filter(
      (el) => el.type === "frame",
    ) as ExcalidrawFrameElement[];
    const onlyFramesSelected = selected.length > 0 && selected.length === frames.length;

    if (onlyFramesSelected) {
      const selectedIds = new Set(selected.map((el) => el.id));
      const hasNonMarker = frames.some((el) => el.frameRole !== "marker");

      const explicit = (value as { frameRole?: "marker" | null })?.frameRole;
      const targetRole =
        explicit !== undefined ? explicit : hasNonMarker ? null : "marker";

      const next = elements.map((el) => {
        if (selectedIds.has(el.id) && el.type === "frame") {
          return newElementWith(el, { frameRole: targetRole });
        }
        return el;
      });

      // zsviczian START -- marker frames cannot own member elements
      if (targetRole === "marker") {
        frames.forEach((frame) => removeAllElementsFromFrame(next, frame));
      }
      // zsviczian END

      return {
        elements: next,
        appState,
        captureUpdate: CaptureUpdateAction.IMMEDIATELY,
      };
    }

    // no (or non-frame) selection → toggle current item default
    const nextRole =
      appState.currentItemFrameRole === "marker" ? null : "marker";
    return {
      elements,
      appState: { ...appState, currentItemFrameRole: nextRole },
      captureUpdate: CaptureUpdateAction.IMMEDIATELY,
    };
  },
  predicate: (_elements, appState, _props, app) => {
    if(appState.activeTool.type === "frame") {
      return true;
    }
    const selected = app.scene.getSelectedElements(appState);
    return selected.length > 0
      ? selected.every((el) => el.type === "frame")
      : false;
  },
  checked: (appState) => appState.currentItemFrameRole === "marker",
  PanelComponent: ({ elements, appState, updateData, app }) => {
    const selected = getSelectedElements(elements, appState);
    const frames = selected.filter(
      (el) => el.type === "frame",
    ) as ExcalidrawFrameElement[];
    const onlyFramesSelected = selected.length > 0 && selected.length === frames.length;

    const isMarker = onlyFramesSelected
      ? frames.every((el) => el.frameRole === "marker")
      : appState.currentItemFrameRole === "marker";

    const label = t2("COMP_FRAME_HINT");
    return (
      <RadioSelection<"marker" | false>
        type="button"
        options={[
          {
            value: "marker",
            text: label,
            icon: markerFrameIcon,
            active: isMarker ? true : undefined,
            testId: "frame-role-marker",
          },
        ]}
        value={isMarker ? "marker" : false}
        onClick={() =>
          updateData({
            frameRole: isMarker ? null : "marker",
          })
        }
      />
    );
  },
});
