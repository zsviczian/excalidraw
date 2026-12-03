/**
 * zsviczian -- keep the published element/store type path as history moves to
 * its own package (PR #503). The plugin and ExcalidrawAutomate consumers import
 * these declarations even though the runtime CaptureUpdateAction comes from
 * the public Excalidraw entry. Keep the compatibility export type-only.
 */
export type {
  CaptureUpdateActionType,
  DurableIncrement,
  EphemeralIncrement,
  Store,
  StoreChange,
  StoreDelta,
  StoreIncrement,
  StoreSnapshot,
} from "../../history/src";
