# Integration and compatibility contracts

This is the compatibility index for the [customization catalog](customizations.md). It describes the supplied source snapshot, not a newly designed API. The linked TypeScript definitions remain authoritative for complete types and optionality. `P:` paths refer to the supplied Obsidian plugin repository, as explained in [README.md](README.md).

## Three different compatibility boundaries

**PR #491 text-session checkpoint:** A window blur keeps the editor open; moving
focus elsewhere in its document submits. An unfocused editor follows external
scene text until the user types again. Obsidian obtains that replacement's
editable Markdown through the existing `onBeforeTextEdit(element, true)` callback,
so its return value may be requested again during an open, externally updated
session. Undefined results retain upstream `originalText`. Deleted text is not
resurrected, and unmount destroys the textarea/listeners without submitting.
Callback signatures, host protocols and saved fields are unchanged. See
[review](pr-491-merge-review.md).

**Internal host protocol.** The plugin and evaluated component runtime register structural capability adapters. Protocol changes can be coordinated across the two repositories with explicit version rejection. They must not expose plugin classes, a raw settings object, a view instance, or undocumented global discovery.

**Public component and scripting surface.** The fork's root exports, imperative API, and the plugin's ExcalidrawAutomate surface may be used by community scripts absent from these snapshots. An empty repository search is not deprecation evidence. Preserve a small compatibility wrapper where possible; removing a method requires a public migration decision, not just a protocol bump.

**Persisted drawing data.** Vaults, embedded scene data, old exports, element references, and library contents outlive a plugin release. Old fields cannot be deleted merely because current creation paths no longer write them. Restore, edit, undo, duplicate, serialize, and export must retain their intended meaning. The plugin's public scripting and saved-data policies apply separately from internal adapter cleanup.

**OBS-040 LaTeX image ink.** The rendered SVG consumes the existing image
`strokeColor` on elements with `customData.latex`. Obsidian owns MathJax
rendering and preserves explicit TeX colors and legacy default ink. The
ordinary stroke action updates the property and its regular current-item
default. The saved fields, public APIs and host protocol remain compatible.

<a id="artifact-contract"></a>
## Runtime and delivery contract — OBS-002/003/004/019/020/021

The production artifact shares one Pica implementation while retaining the
existing image resize options. Pako must reconstruct the exact WOFF2 and
HarfBuzz binaries from gzip, and the Xiaolai registry must retain every URI
and Unicode range in order. Separate locale modules must own their own data
even when they share an identical payload. See the [compaction checks](runtime-compaction.md).

PR #491 compacts locale JSON only in the production Obsidian artifact. Empty
strings and strings equal to English are omitted because upstream `t()` already
resolves those values to the same English fallback. Preserve nested object
shape, non-string values, English, completion percentages and source locale
files. All languages remain available. ESM, original development JSON source maps,
the runtime inflater,
dependency graph and four-file contract are unchanged. Exhaustive effective-
translation, actual built-label and full consumer size gates apply.

[buildObsidianPackage.js](../../scripts/buildObsidianPackage.js), [obsidianEntry.ts](../../packages/excalidraw/obsidianEntry.ts), the [package manifest](../../packages/excalidraw/package.json), and `P: src/core/managers/PackageManager.ts` define the delivery boundary. The required runtime artifact names are:

```text
packages/excalidraw/dist/obsidian/excalidraw.production.min.js
packages/excalidraw/dist/obsidian/excalidraw.production.min.css
packages/excalidraw/dist/obsidian/excalidraw.development.js
packages/excalidraw/dist/obsidian/excalidraw.development.css
```

The JavaScript is a single IIFE per environment with no runtime chunk graph. React, ReactDOM, and JSX-runtime dependencies resolve through the plugin's private runtime bindings, not bundled duplicate React or ambient `window.React`. The host stylesheet is loaded through the dedicated entry. Required fonts, including Assistant, are embedded; the intentional lazy CJK path must be verified separately. Font subsetting uses the non-worker path. Mermaid is provided lazily through plugin Extras rather than bundled as a second eagerly initialized engine. A browser having `Worker` support does not eliminate the offline asset-delivery constraint.

Normal ESM output and declarations remain required alongside the Obsidian artifacts. A working IIFE alone does not prove the package can be consumed through `exports` or its declaration graph. The source-level declaration-path and external-dependency discrepancies are recorded as [F02](decustomization.md#f02); do not consider those verified packaging behavior.

The plugin shares an evaluated runtime across editor roots. Each editor has a stable `ownerDocument`; moving to a different document means recreating that editor, not mutating its ownership in place. Owner-document DOM, constructors, animation frames, timers, portals, and image decoding must not accidentally attach to the runtime's original window. Conversely, plugin persistence deliberately belongs to the main-window storage boundary. A popout DOM fix must not migrate storage ownership. Closing one view must not cancel another view's work or clear another runtime registration. Teardown and migration must prevent late callbacks from reviving an unmounted editor. See V01, V03, and V11 in [validation.md](validation.md).

## Host registries — OBS-005/006

PR #478 updates the converter implementation to 3.1.0 while preserving the
unreleased Extras Mermaid service version 3.0.0, by explicit maintainer direction.
That service version is a paired compatibility contract, not an alias for the
converter's npm version. Extras inlines the per-diagram imports into its single
CommonJS payload. No runtime chunks, remote loader or new protocol surface is
introduced; the plugin's exact-version check stays unchanged.

Both registrations are scoped to the evaluated package module, not to individual views. Both reject a mismatched `protocolVersion` and return an idempotent disposer protected by a unique token: disposing an older registration must not clear a newer one. The adapter implementations read relevant settings at call time rather than permanently capturing their initial values.

### Common host, protocol 1

Canonical definition: [commonObsidianHost.ts](../../packages/common/src/commonObsidianHost.ts). Consumer adapter: `P: src/core/managers/obsidianCommonHostAdapter.ts`.

| Capability | Purpose and fallback boundary |
| --- | --- |
| `getDeviceInfo()` | Desktop/mobile/phone/tablet and OS flags, or `null`, without importing Obsidian. |
| `getDesktopUIMode()` | Host choice of desktop presentation. |
| `getPreferredUIMode(formFactor)` | Semantic UI preference for the requested form factor. Helpers normalize invalid modes and supply standalone behavior. |
| `getCanvasLimits()` | Device-sensitive maximum canvas area and dimension. Standalone helper defaults are 16,777,216 area and 32,767 dimension. |
| `getHighlightColor(background, opacity)` | Host-aware highlight/contrast color; standalone fallback remains available. |

[commonObsidianUtils.ts](../../packages/common/src/commonObsidianUtils.ts) is the normalization/default layer. Preserve fake-host tests, standalone calls without a host, live settings, invalid-mode normalization, version rejection, and stale disposal.

### Excalidraw host, protocol 4

Plugin PR #3027 advances the paired protocol to 4 for SVG insertion preparation
and the editor-scoped SVG file action (OBS-039). Protocol 3 is rejected. The
Mermaid service/Extras API remains unchanged. The original
plugin PR #3019 coordinated protocol 3 across the component and plugin. Its
`lucide` image-menu action passes its initiating editor ID to the plugin; the
registry never retains an active view. The plugin resolves that exact live API
and rejects protocol 2 during package loading. Other named actions keep their
previous call form. The Mermaid service shape below is unchanged. This is a
local paired integration until the matching package/declarations are published
and installed by the plugin maintainer.

On 2026-10-28 the maintainer authorized merging the paired source checkpoint
before publication, and will advance the fork version and plugin dependency in
a later release step. Keep the protocol-3 rejection and exact-package release
gate; this approval does not declare the currently published package compatible.
The same unpublished-pair release gate applies to protocol 4.

**PR #475:** Converter 3/Pele is provided lazily by Extras Mermaid component `3.0.0`, with an exact plugin gateway check. No Obsidian 1.15 engine is used. The host/public service remains `{loaded, api}`; readonly converter skeletons require immutable image-source attachment, not a protocol bump. Both installed and generated-local declaration checks pass. Saved `customData.mermaidText` remains editable in main/popout. See the [PR #475 review](pr-475-merge-review.md).

**Mermaid previews:** The surrounding preview panel must match the exported
canvas's opaque white background (light theme) or its renderer-filtered
`#121212` background (dark theme). A host override of `--default-bg-color` must
not affect it. Reset clears the inline background; export errors retain their
original error and the matching themed background. The native dialog probe
checks actual pixels and computed colors in both owning windows.

**TTD close control:** Both Mermaid and text-to-diagram opt into the shared
Dialog close button on desktop as well as phone layouts. Exactly one named
button must appear at the top right, clear of the tabs. Pointer activation,
keyboard activation and Escape use the same existing close/cleanup path;
closing must not submit or insert a diagram and must preserve the scene.
Other desktop dialogs retain their existing close-button policy.

**PR #482 conversion:** The host supplies converter 3.6.0 / Pele 1.13.0 through
the unchanged loaded/api service. Dialog and paste use upstream's elbow-flowchart
default; explicit dialog options are forwarded unchanged, and a definition's
curve wins. Gantt, timeline and quadrant output is native editable geometry.
Image-only kinds must still retain editable source and valid files. Errors count
original source lines; do not remap them a second time. Extras bundles every
lazy module offline. No host protocol or scene schema change.
Legacy `flowchart.curve` linear/basis defaults remain accepted by host/EA types
and the Extras module; definition settings override them. The compatibility
path uses converter 3.6's internal Pele and conversion stages, preserving
source/error identity, font size, limits and image/native output. Recheck these
pinned internal imports on each converter upgrade.

Canonical definition: [obsidianExcalidrawHost.ts](../../packages/excalidraw/obsidianExcalidrawHost.ts). Consumer adapter: `P: src/core/managers/obsidianExcalidrawHostAdapter.ts`.

| Capabilities | Meaning |
| --- | --- |
| `isDoubleTapEraserEnabled()`, `isPenModeCrosshairVisible()`, `isSingleFingerPanningEnabled()`, `isDoubleClickTextEditingDisabled()` | Input preferences. |
| `getZoomToFitMaxLevel()`, `getZoomStep()`, `getZoomMin()`, `getZoomMax()` | Zoom preferences and limits. |
| `isContextMenuDisabled()`, `shouldSyncElementLinkWithText()` | Host interaction/link policy. |
| `loadFontFromFile(filename)` | Promise of vault font bytes or `undefined`; not a view or file-system object. |
| `getMermaid()` | Promise of `ObsidianMermaidService`: existing `{loaded: boolean, api: Promise<converter>}` shape, loaded lazily through the plugin. |
| `runAction("anyFile" \| "LaTeX" \| "card" \| "lucide" \| "importSVG", editorId?)` | Narrow host commands rather than discovery of a plugin instance. Lucide and SVG import supply the initiating editor ID; missing/stale IDs cannot choose another drawing. |
| `prepareMermaidSVGInsert(editorId, diagram)` (protocol 4) | Host choice before SVG Mermaid insertion: returns staged native data, the original SVG image data, or null to cancel. Exact editor/file/document identity is guarded by the plugin. No host objects cross the boundary. |
| `getLabel(key)` | Host-owned labels. |
| `attachInlineLinkSuggester(inputEl, widthWrapper?, container?, suppressPlaceholder?)` | Returns `ObsidianKeyBlocker`, with `isBlockingKeys()` and `close()`; caller owns closing it. |

PR #472 keeps that service and public `loadMermaid()` result unchanged. The
upstream dialog's `status`/`reloadRequired` fields are internal UI state,
adapted in `MermaidToExcalidrawLib.ts`; they do not change protocol 2. Mermaid
code remains Extras-provided. Web-app service-worker precaching is independent
of Obsidian vault images and scene loading.

The 2026-10-23 consumer correction derives the plugin's ambient package-host
adapter, protocol/registration declarations and public loadMermaid function
from these published types. Do not substitute TTDDialog's UI type for the host
service. Its prebuild regression test checks the actual plugin producer and
bridge against installed declarations. See the [correction record](pr-472-merge-review.md).

[obsidianUtils.ts](../../packages/excalidraw/obsidianUtils.ts) delegates service/settings calls. Optional standalone paths use documented defaults; host-required operations must fail explicitly rather than silently invent a plugin. The residual global laser-settings lookup is **not** part of this typed contract and remains F03 debt.

<a id="component-extension-surface"></a>
## Extra props — OBS-007/008/009/010/011/016/023/030/032

Canonical definitions: [types.ts](../../packages/excalidraw/types.ts), forwarding in [index.tsx](../../packages/excalidraw/index.tsx), execution in [App.tsx](../../packages/excalidraw/components/App.tsx), [App.text.ts](../../packages/excalidraw/components/App.text.ts), and [App.clipboard.ts](../../packages/excalidraw/components/App.clipboard.ts). `P: src/view/components/ExcalidrawRoot.ts` wires the host callbacks; `ExcalidrawView.ts` and `src/view/managers/DropManager.ts` implement the corresponding behavior.

| Fork addition/change | Contract that must survive migration |
| --- | --- |
| `initState?: AppState` | Synchronous constructor-state injection. The plugin also supplies initial appState via upstream `initialData`; matching data alone does not prove identical first-render timing. |
| `onBeforeTextEdit(textElement, isExistingElement): string` | Supplies editable raw text instead of assuming displayed text is the source. |
| `onBeforeTextSubmit(textElement, nextText, nextOriginalText, isDeleted)` | `nextText` is wrapped. Returns `{ updatedNextOriginalText: string, nextLink: string }`, not the historical tuple described in old changelog material. |
| `onDrop(event): boolean \| Promise<boolean>` | Awaitable pre-insertion host interception; `false` stops the native drop path. |
| Existing `onPaste(data, event, files)` gains `ParsedDataTransferFile[]` | Third argument is provided before native insertion; preserve upstream cancellation semantics and the nullable clipboard event. |
| `onViewModeChange(isViewModeEnabled)` | Notification used when view mode is toggled. |
| `onLinkHover(element, pointerEvent)` | Host hover preview/navigation integration. |
| `renderWebview?: boolean` | Electron webview rendering path; not a universal browser capability. |
| `renderEmbeddableMenu(appState): JSX.Element \| null` | Host embed control surface. |
| `renderMermaid?: boolean` | Enables the host Mermaid workflow. |
| `onContextMenu(elements, appState, onClose)` | Returns host JSX or `null`; `onClose` accepts an optional callback. |
| `insertLinkAction(linkVal)` | Host link/search action, including mobile link editing. |

Upstream already supplies `ownerDocument`, `initialData`, `onLinkOpen`, `renderEmbeddable`, `renderTopRightUI`, `theme`, `onThemeChange`, `UIOptions.getFormFactor`, and image insertion options in this snapshot. Their use by the plugin is **not** itself a fork customization. Prefer extending/reusing these surfaces where equivalent lifecycle and callback semantics can be established.

For PR #497, Obsidian Markdown containing links retains line-wise creation
during ordinary multiline paste. `ExcalidrawView.onPaste` resolves individual
links and image-only lines after the component inserts them. Shift-paste
still creates one text element. The component text factory derives persisted
`rawText` from unwrapped `originalText` for both initial paste and split
output. The optional upstream toast action affects transient UI state.
[Merge review](pr-497-merge-review.md).

PR #499 adds the upstream remembered paste choice for ordinary desktop text,
including the reverse toast action and single-step undo. Markdown link and
image imports still create separate source lines for the host and do not read
or write the preference. Plain paste stays one element. Obsidian phones
retain the existing one-time split action on ordinary multiline text and do
not apply or set the auto-split preference. The preference uses editor-local
storage through the owning window and never enters a drawing or plugin data.
[Merge review](pr-499-merge-review.md).

PR #500 moves standalone paste preference storage to `AppState.splitOnPaste`.
Obsidian retains device-local storage under the existing key in the shared
runtime's main application window. Drawing views and popouts observe the same
choice, while Markdown import and the one-time phone action leave it alone.
[Merge review](pr-500-merge-review.md).

## Imperative API additions and changed semantics — OBS-007/017/022/028/029

The public object is assembled in `App.tsx` and declared in `ExcalidrawImperativeAPI` in [types.ts](../../packages/excalidraw/types.ts). A method on `AppClassProperties` alone is not proof of public exposure: notably, `setSelection` is not added to the public imperative object by this fork.

| Surface | Compatibility detail |
| --- | --- |
| `history.undo()`, `history.redo()` | Added alongside upstream `history.clear()`. Preserve history ordering and selection behavior. |
| `zoomToFit(...)` | Host-facing wrapper accepts target/max-zoom/margin inputs and delegates to upstream viewport calculations; it is not an independent complete zoom engine. |
| `refreshEditorInterface()`, `isTouchScreen()`, `setDesktopUIMode(...)`, `setMobileModeAllowed(...)`, `isTrayModeEnabled()` | Host UI/device controls; tray semantics exceed upstream form-factor selection. |
| `setForceRenderAllEmbeddables(force)` | Controls forced embed rendering; the current implementation forces state work when enabling it. |
| `getColorAtScenePoint({ sceneX, sceneY })` | Returns sampled color or `null`, including canvas/background fallback behavior. Used by plugin color tools. |
| `startLineEditor(...)`, `refreshAllArrows()`, `updateContainerSize(...)` | Host editing/geometry entry points. Preserve selection, point indices, binding, and text-measurement ordering. |
| `selectElements(elements, highlightSearchResult?)` | Optional transient search-result emphasis; selection uses synchronous state application with no captured undo entry. |
| `sendBackward(elements)`, `bringForward(elements)`, `sendToBack(elements)`, `bringToFront(elements)` | Select requested elements and dispatch the corresponding existing actions. Do not replace with independent index manipulation. |
| `getHTMLIFrameElement(...)` | Host access to a rendered iframe/webview. The public object adapts ID lookup; internal implementation also handles element lookup. Returned DOM belongs to its editor document. |
| `addFiles(files)` and `addFiles({ files, skipSvgNormalization? })` | Preserve the original array form. The optional `ReadonlySet<FileId>` certifies already-normalized host SVGs for this call only. Do not persist it or apply it indiscriminately to untrusted input. The current call forces replacement through `addMissingFiles(..., true, ...)`; the preceding old comment claiming existing files are never updated is stale. |
| `awaitImageFiles(fileIds)` | Snapshots currently pending cache promises, waits with `Promise.allSettled`, then yields a microtask. It does not wait for images submitted later, guarantee successful decode, or guarantee a browser paint. Plugin migration uses it to bound batches. |
| `updateScene({ ..., forceFlushSync? })` | Extra synchronous appState publication option. Observe actual state/selection timing when replacing it with an upstream API. |

`P: src/shared/ExcalidrawAutomate.ts`, `src/view/ExcalidrawView.ts`, and plugin view/asset managers are active consumers of these families. Compatibility names can remain even after their implementation becomes a direct upstream delegate.

PR #458 moves input selection/crop/resize implementation into `AppSelectionTool` without changing these host/public contracts or protocol versions. The fork's `AppClassProperties.setSelection` remains on App; it is still not a new method on the returned imperative API. The unlocked-overlap override belongs to the extracted selection tool, while host selection/z-order wrappers stay on App.

PR #462 adds the unchanged upstream `selection.select/add/remove/clear` API alongside the legacy host methods. `selectElements(elements, highlightSearchResult?)` remains synchronous, allows locked targets, uses exactly the supplied IDs and skips capture; the new API resolves scene IDs, expands groups unless deep, filters locked targets unless requested, follows editor-session/link state and applies on the next render. Preserve both contracts. Group helpers move to upstream `App.selection.ts`; no host protocol or saved-field changes. See the [merge review](pr-462-merge-review.md).

PR #463 changes only upstream crop internals and text corner sizing. `PointerDownState.drag.lastOffset` is transient and additive; existing plugin `onPointerDown` arguments and grouped-link interception remain unchanged. The dimension helper needed by `updateContainerSize` is now exported by upstream itself. Host protocols, legacy imperative methods, raw Markdown, image/PDF customData and serialized fields remain unchanged. See the [merge review](pr-463-merge-review.md).

## Extra root-library exports — OBS-007/013/029/030

[PR #519](pr-519-merge-review.md) routes flat PNG `exportToBlob` through
`exportScene` before any full-size canvas allocation. Preserve callback
arguments, independent viewport and drawing scale, truncation, frame options
and editable metadata. Canvas and non-PNG formats keep their previous paths.
The single-file artifact uses upstream's local compressor without a worker URL.

The optional `largeFileExport` PNG configuration lets a host supply an async
confirmation, an abort signal, and progress handling. The encoder calls the
confirmation with actual output dimensions above 1 billion pixels and enforces
the 4 billion pixel and existing edge limits before prompting. The legacy PNG
adapter forwards the options for file export. Clipboard calls ignore them.

PR #468 adds upstream `exportScene` while retaining public `exportToCanvas`, `exportToSvg`, `exportToBlob` and the flat `exportToClipboard` form through `obsidianExport.ts`; the clipboard adapter also accepts upstream's new data/config form. Legacy plugin callers and scripting signatures stay unchanged. Frame palette/render settings move to explicit config rather than leaking through sanitized appState. No host protocol version changes. [Review and SVG/link evidence](pr-468-merge-review.md).

The following are exposed by the fork's [root entry](../../packages/excalidraw/index.tsx) in addition to upstream's exports. Some merely re-export upstream helpers; public exposure, not a new algorithm, is the fork change.

| Family | Export names |
| --- | --- |
| Bounds, selection, geometry, text | `getCommonBoundingBox`, `getMaximumGroups`, `measureText`, `wrapText`, `getLineHeight`, `getFontString`, `getFontFamilyString`, `getBoundTextMaxWidth`, `intersectElementWithLine`, `refreshTextDimensions`, `getContainerElement` |
| Ordering and parsing | `syncMovedIndices`, `syncInvalidIndices`, `safelyParseJSON` |
| Fonts and palette | `registerLocalFont`, `getFontMetrics`, `getFontFamilies`, `registerFontsInCSS`, `getCSSFontDefinition`, `loadSceneFonts`, `getDefaultColorPalette` |
| Mermaid and embeds | `mermaidToExcalidraw`, `getSharedMermaidInstance`, `loadMermaid`, `getEmbedLink` |
| Host configuration | `configureObsidianCommonHost`, `OBSIDIAN_COMMON_HOST_PROTOCOL_VERSION`, `configureObsidianExcalidrawHost`, `OBSIDIAN_EXCALIDRAW_HOST_PROTOCOL_VERSION` |

The registration interfaces/disposer types are exported by their defining host modules (and the common package index); this list does not assert that the component root directly re-exports every associated type. The plugin maintains corresponding ambient library declarations.

`registerFontsInCSS` and the root `getEmbedLink` alias have declaration/documentation evidence but no current direct plugin runtime invocation identified. `getEmbedLink` still has internal component callers. `getCSSFontDefinition` and its `getContentLegacy` path are actively consumed by plugin font/export loading. Those distinctions prevent a misleading “legacy/unused” deletion. Preserve public aliases or make an explicit deprecation decision; consider moving behavior behind upstream helpers without changing the surface.

## Persisted fields and identities — OBS-009/010/012/013/014/015/016/018/026/037

PR #471 adopts upstream worker font sets while preserving the fork's public
`Fonts.loadFontFaces(families, characters, Document)` call form; its third
argument also accepts a FontFaceSet. Internal document callers pass their own
font set, and the plugin retains control of replacing Local Font faces. The
Instagram provider addition and clipboard loader-script filtering do not
change host callback arguments, Local Font ID 4 or any persisted field.
See the [merge review](pr-471-merge-review.md).

Canonical shapes: [element/types.ts](../../packages/element/src/types.ts), [obsidianTypes.ts](../../packages/excalidraw/obsidianTypes.ts), [types.ts](../../packages/excalidraw/types.ts), defaults in [newElement.ts](../../packages/element/src/newElement.ts), restoration in [restore.ts](../../packages/excalidraw/data/restore.ts), and export in [scene/export.ts](../../packages/excalidraw/scene/export.ts). Some `customData` keys are intentionally not rigidly typed in the base element definition.

| Data/identity | Meaning and retirement constraint |
| --- | --- |
| Text `rawText` | Markdown source separate from `text`/`originalText`; restored, edited, pasted, transformed, serialized, and exported. Upstream restoration in this snapshot removes legacy rawText, so a blind merge loses this contract. |
| Base `hasTextLink?`, ordinary `link`, text/container link ownership | Render and activate links encoded in text without inventing a duplicate explicit link. |
| `customData.legacyTextWrap` | Preserve historical whole-ellipse and diamond wrapping. Pie slices use upstream's outside label dimensions. |
| Ellipse `arc?: EllipseArc \| null` | Existing SVG and scripting consumers can omit the arc for a whole ellipse. Creation and restore normalize it to `null`. Partial arcs persist in radians. |
| Selective eight-character alphanumeric element IDs | Markdown-addressable references; not all elements use this generator. Preserve old references regardless of the generator used for new elements. |
| Font ID `4` / Local Font | Persistent/public numeric identity used by host fonts and scripts. Preserve fallback, local replacement, export, and reload behavior. |
| `customData.strokeOptions` | Custom pen/highlighter settings and their nested pressure/easing/outline/cap/taper interpretation. Saved highlighters require the matching layered renderer and SVG path. |
| `frameRole?: "marker" \| null` | Marker frames do not capture members. They have separate presentation flags and are excluded from rendering and embedded SVG scenes. Editable PNG metadata retains the original restored elements. Ordinary frame and undo behavior must remain intact. |
| `customData.frameColor` | Per-frame `fill`, `stroke`, `nameColor` overrides, distinct from host render configuration. Preserve numeric SVG stroke width separately; F01 is a defect, not a new color contract. |
| Iframe/embeddable `scale: [number, number]` | Magnification independent of element bounds, including Shift-resize behavior. |
| `iframe.customData.generationData.html` | Raw source for diagram-to-code and Automate's HTML iframe. The editor encodes a sandboxed preview at render time. A data URL in an `embeddable.link` remains a separate host embed. |
| `customData.isAnchored` | Image/embed-aware resize protection; exposed by plugin scripts. |
| Image `customData.pdfPageViewProps` | PDF view-box fields `left`, `bottom`, `right`, `top`, optional `rotate`; plugin PDF/image flows depend on the metadata. |
| Image `customData.doNotInvertSVGInDarkMode`, `customData.invertBitmapInDarkmode` | Case-sensitive inversion flags. Canvas and SVG must agree and avoid collisions when the same file has differing inversion use. |
| `customData.mermaidText` | Editable original diagram source, including the converted image/diagram workflow. |
| Binary-file `name` | Host file metadata retained through ingestion/restoration. |
| Legacy numeric `currentItemStrokeWidth` | Host/script bridge beside upstream width keys; not restricted to the five toolbar presets. Preserve numeric widths when mapping UI keys. |

`ObsidianPenStrokeOptions`, `ObsidianPenOptions`, `ObsidianPenStyle`, `ObsidianResetCustomPenState`, extended fill styles, and pen-type strings are canonically defined in the fork. `P: src/types/penTypes.ts` and the plugin pen menu alias those types instead of maintaining separate copies. Edit the canonical definitions and verify the plugin compilation in the same coordinated change.

Most palette, UI-mode, pinned-script, custom-pen selection, gesture, grid, highlight, dynamic-style, and frame-render settings are host-provided AppState, not automatically saved scene schema. The explicit storage configuration in [appState.ts](../../packages/excalidraw/appState.ts) determines which survive browser/server/export persistence. Do not infer persistence merely from a TypeScript property or inadvertently begin exporting host settings. Clear/reset and first-render initialization are part of the contract even for nonpersisted fields.

PR #465 adds upstream W wrap/unwrap via instance-scoped AppWrap; no host adapter or public root/imperative signature changes. Transient original-container caches are not serialized. Preserve explicit link ownership: bind/wrap places the merged link on the container, deletion by W transfers it to surviving text, and rewrap transfers it back. Raw Markdown/hasTextLink fields remain. Regular Unbind leaves its container alive and follows upstream's updated selection/fixed-width behavior. Marker frame membership/naming and legacy theme notifications remain; only the redundant/inert actionFrame file differences retire. Delete frame retains children; Cut includes and deletes them, matching its payload. See [PR #465 review](pr-465-merge-review.md).


## PR #469 scoped rendering checkpoint (2026-10-20)

The fork adopts upstream RenderEnvironment (canvas/image/path factories,
optional document and textMetrics), AppHost and per-call export environment.
The plugin continues to pass its stable ownerDocument; it does not configure a
global current window or a process-wide render-environment setter. Both typed
Obsidian protocols and all persisted/public host contracts remain unchanged.
Legacy getDimensions may choose an independent viewport and drawing scale;
that scale must reach both StaticSceneRenderConfig.scale and renderConfig.scale.
Source image cancellation, awaitImageFiles and the synchronous migration unmount
remain required. See [the review](pr-469-merge-review.md) for complete preservation
and partial-retirement evidence.

## PR #483 minimap and zoom integration

The upstream minimap is browser-only AppState, omitted from exported scenes. Its host layout gate includes full/tray via isFullPanelMode and compact explicitly; mobile, short, UI-disabled and navigation-disabled editors cannot expose a dead toggle. TrayMenu owns its footer renderer. Zoom menu/wheel limits read existing live host capabilities. Protocols, saved scene fields and plugin dependencies are unchanged. The Obsidian artifact uses upstream main-thread rendering without a worker URL. See [review](pr-483-merge-review.md).

## Runtime compaction (2026-11-20)

The existing published `Fonts` registry is consumed by plugin CJKLoader and FontManager. Font IDs, URL/descriptor data, settings and document ownership remain unchanged. Production WASM restores exact bytes; shared locale paths retain default and named JSON exports. No new public API, protocol or persisted format. See [runtime compaction](runtime-compaction.md).

## Color picker focus ownership (#3061)

**PR #496:** the existing focus contract is now supplied verbatim by upstream #12700; no API/protocol or saved-scene changes. Keep the Obsidian portal bridge and independent main/popout keyboard coverage. [Review](pr-496-merge-review.md).

When opening a properties popup, an already-focused descendant in that popup owning document retains focus, including when the shared runtime was evaluated in another document. Existing touch autofocus suppression and default behavior for an unfocused popup remain. See [the checkpoint](color-shortcuts-3061.md).

## PR #503 region layout and packaging

Full and compact editors use upstream regions and the existing host callbacks. The Obsidian action rail, pin buttons and mobile/tray workflows remain owned by the active view. Region measuring and scheduled updates use its owner window. The `element/src` and `element/src/store` history type aliases preserve the published declaration references for existing plugin and ExcalidrawAutomate consumers. The pinned pnpm workspace builds both package formats, and the Obsidian consumer still reads its usual four artifacts. [Merge review](pr-503-merge-review.md)
