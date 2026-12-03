import { Popover } from "radix-ui";
import clsx from "clsx";
import React, { type ReactNode } from "react";

import { isInteractive } from "@excalidraw/common";

import { useEditorInterface } from "./App.context";
import { Island } from "./Island";
import { ObsidianRadixPortal } from "./ObsidianRadixPortal";

interface PropertiesPopoverProps {
  className?: string;
  container: HTMLDivElement | null;
  children: ReactNode;
  style?: object;
  onClose: () => void;
  onKeyDown?: React.KeyboardEventHandler<HTMLDivElement>;
  onPointerLeave?: React.PointerEventHandler<HTMLDivElement>;
  onFocusOutside?: Popover.PopoverContentProps["onFocusOutside"];
  onPointerDownOutside?: Popover.PopoverContentProps["onPointerDownOutside"];
  preventAutoFocusOnTouch?: boolean;
  preferVerticalPlacement?: boolean; // zsviczian -- allow the font picker to fit narrow panes
}

export const PropertiesPopover = React.forwardRef<
  HTMLDivElement,
  PropertiesPopoverProps
>(
  (
    {
      className,
      container,
      children,
      style,
      onClose,
      onKeyDown,
      onFocusOutside,
      onPointerLeave,
      onPointerDownOutside,
      preventAutoFocusOnTouch = false,
      preferVerticalPlacement = false, // zsviczian -- narrow font picker only
    },
    ref,
  ) => {
    const editorInterface = useEditorInterface();
    const isMobilePortrait =
      editorInterface.formFactor === "phone" && !editorInterface.isLandscape;

    return (
      /* zsviczian -- the body portal avoids displaced controls in Obsidian popouts */
      <ObsidianRadixPortal portal={Popover.Portal} container={container}>
        <Popover.Content
          ref={ref}
          className={clsx("focus-visible-none", className)}
          data-prevent-outside-click
          side={
            isMobilePortrait || preferVerticalPlacement ? "bottom" : "right"
          } // zsviczian -- let Radix flip above narrow triggers
          align={
            isMobilePortrait || preferVerticalPlacement ? "center" : "start"
          } // zsviczian -- center within collision bounds
          collisionPadding={preferVerticalPlacement ? 8 : undefined} // zsviczian -- keep clearance from narrow pane edges
          alignOffset={-16}
          sideOffset={20}
          collisionBoundary={container ?? undefined}
          style={{
            zIndex: "var(--zIndex-ui-styles-popup)",
            marginLeft:
              editorInterface.formFactor === "phone" ? "0.5rem" : undefined,
          }}
          onPointerLeave={onPointerLeave}
          onKeyDown={onKeyDown}
          onFocusOutside={onFocusOutside}
          onPointerDownOutside={onPointerDownOutside}
          onOpenAutoFocus={(e) => {
            // Radix checks the runtime document and can overwrite focus already
            // placed by a picker rendered in another document.
            const content = e.target;
            const ownerWindow = container?.ownerDocument.defaultView;
            if (
              ownerWindow &&
              content instanceof ownerWindow.HTMLElement &&
              content.contains(content.ownerDocument.activeElement)
            ) {
              e.preventDefault();
            }
            // prevent auto-focus on touch devices to avoid keyboard popup
            if (preventAutoFocusOnTouch && editorInterface.isTouchScreen) {
              e.preventDefault();
            }
          }}
          onCloseAutoFocus={(e) => {
            e.stopPropagation();
            // prevents focusing the trigger
            e.preventDefault();

            // return focus to excalidraw container unless
            // user focuses an interactive element, such as a button, or
            // enters the text editor by clicking on canvas with the text tool
            if (
              container &&
              !isInteractive(container.ownerDocument.activeElement)
            ) {
              // zsviczian -- preserve focus in the popup's owning window
              container.focus();
            }

            onClose();
          }}
        >
          <Island padding={3} style={style}>
            {children}
          </Island>
          <Popover.Arrow
            width={20}
            height={10}
            style={{
              fill: "var(--popup-bg-color)",
              filter: "drop-shadow(rgba(0, 0, 0, 0.05) 0px 3px 2px)",
            }}
          />
        </Popover.Content>
      </ObsidianRadixPortal> //zsviczian </Popover.Portal>
    );
  },
);
