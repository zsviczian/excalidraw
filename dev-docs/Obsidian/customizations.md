# Customization catalog

Read with the [complete file ledger](file-inventory.md), [contracts](contracts.md), and [validation matrix](validation.md). Stable IDs describe behavior, not original commits. Status and subsystem owner roles are indexed in [file-inventory.json](file-inventory.json). All decisions below are based on the supplied snapshots; no runtime removals were made in this audit.

## Architecture in one paragraph

The plugin loads an isolated component IIFE through `P: src/core/managers/PackageManager.ts`, installs common/component host adapters, and mounts `P: src/view/components/ExcalidrawRoot.ts` with an owning document and host callbacks. Fork-owned helpers (`commonObsidianHost`, `obsidianExcalidrawHost`, `obsidianText`, `obsidianUtils`, `ObsidianRadixPortal`, custom pen paths) provide the main separation. Remaining deltas reach into shared element factories, restoration, input, rendering, UI actions, and packaging because hooks alone do not cover saved-data semantics or all host lifecycle constraints. The cheapest long-term architecture preserves those narrow boundaries rather than maintaining parallel upstream engines.

<a id="obs-001"></a>
## OBS-001 — Fork policies and durable inventory

**Maintain.** [AGENTS.md](../../AGENTS.md) and [CONTRIBUTING.md](../../CONTRIBUTING.md) replace the supplied upstream's short pointers with conservative fork/merge policies, fingerprints, typed host boundaries, private React and Mermaid constraints, package release gates, and cross-repository verification. Both now require this inventory to change with the implementation. `packages/excalidraw/CHANGELOG.md` also contains historical fork hook entries; its old text callback signatures are not the current API contract.

This is repository governance, not a runtime customization. Retain the policy differences, keep rules centralized, and use this catalog for evidence rather than copying another policy body into each entry. When retiring a difference, retain its stable ID, source/replacement, review reference, and validation. Do not infer history or accept a checksum as semantic review. **Gate:** inventory/checker validation and ordinary documentation diff review.

The [merge playbook](validation.md#merge-playbook) sequences the review, pre-merge CLI baseline when needed, evidence-based decustomization, and risk-based UI validation required by the root policies.

<a id="obs-002"></a>
## OBS-002 — Package identity and dependency graph

The root development tools pin `7zip-bin-full@26.6.0` for the Obsidian
production build. No encoder binary ships to the plugin or ESM consumer.

**PR #478:** Converter 3.1.0 remains dev-only in the fork. Extras bundles its
Pele lazy modules in one offline payload, retaining the unreleased 3.0.0 service
handshake. Fork security resolutions and exact dependency locks remain; no
package/API version bump. See [merge review](pr-478-merge-review.md).

**PR #475 (2026-10-27):** Converter 3.0.0 stays dev-only in the fork; Pele 1.8.0 is supplied through Extras. The merged lock retains fork security resolutions and prunes old Mermaid dependencies. No fork package/release bump. See the [PR #475 review](pr-475-merge-review.md).

**Minimize, with packaging defects to investigate.** [Package manifest](../../packages/excalidraw/package.json), [root manifest](../../package.json), and [lockfile](../../yarn.lock) differ in package scope/version, source/types/files fields, build/publish scripts, overrides/resolutions, and development dependencies. The component removes `@excalidraw/common`, `@excalidraw/element`, and `@excalidraw/math` runtime dependencies, moves Mermaid to development dependencies, and adds Obsidian build tooling. Root tooling adds Yarn and local repository scripts. Override comments cite scanner findings; this audit does not independently certify vulnerability status or the compatibility of forced versions.

`P: package.json` pins `@zsviczian/excalidraw` `0.18.140`; `P: PackageManager.ts` consumes its `dist/obsidian` payload. The IIFE aliases workspace sources, but the **unchanged ESM builder still externalizes common/element/math**. Thus IIFE bundling is not evidence that removing those dependencies is safe for the published ESM package. Audit the packed dependency graph and consumer installs separately. Retain scope and host delivery; remove obsolete pins only after matching resolved upstream dependencies and relevant security/build evidence. Keep unrelated lockfile refreshes out of behavior patches. **Gate:** V01; backlog F02 and D16.

**zsviczian dependency review, 2026-10-11:** Sass 1.51.0 moves from component runtime dependencies to development dependencies, preserving the existing compiler version and CSS build behavior. It compiles SCSS during packaging and is absent from the runtime source imports; plugin consumers use the prebuilt artifact. Upstream also classifies Sass as a runtime dependency, so this manifest correction remains a small upstreamable fork difference. The root resolution and `yarn.lock` pin `source-map-js` to patched 1.2.2 ([advisory](https://github.com/advisories/GHSA-68fv-2mgg-jv7q)). JSON manifest changes are fingerprinted here because JSON cannot carry inline comments. Package version and host protocols stay unchanged; no release is published in this checkpoint.

The currently published 0.18.140 still installs Sass into the plugin. Until the next component release, the plugin overrides that transitive dependency to Sass 1.98.0/Chokidar 4 and replaces its build-only `rollup-plugin-copy` with native file copying. This removes all `braces` paths from the plugin's installed and locked dependency graph; all plugin `source-map-js` paths resolve to 1.2.2. Remove the Sass bridge after installing a component release with the corrected manifest. Other monorepo development tooling still uses `braces`; the [advisory](https://github.com/advisories/GHSA-vfj7-8cjw-p6xm) has no patched release at this review date, so this checkpoint does not claim to remediate the entire monorepo development tree. Normal ESM/declaration discrepancies in F02 remain outside this fix.

Verification: component Obsidian/declaration build, plugin production/library builds, manifest formatting and inventory checks pass. A local tarball made with lifecycle scripts disabled confirms Sass is development-only; its existing normal ESM files are not claimed as a fresh ESM build. Windows Obsidian 1.14.4 smoke passes with the local fork; a separate smoke using the published 0.18.140 artifacts passes main-window, direct-popout and moved-popout input/save/cleanup checks. Repository-wide component typecheck still fails in the documented `window.h`/stale test-type lane. The plugin bundle is 5,051,865 bytes with the published component (191,015 bytes of headroom) and 5,057,617 with the local fork (185,263 bytes of headroom). Both are below the repository's 5 MB target, defined as 5 × 1024 × 1024 = 5,242,880 bytes. No full CodeScanner, macOS or physical-mobile run is claimed. The highest-probability regression is a missing copied manifest or declaration file; verify packaging first, then cold startup/editing in a main window and popout. macOS and mobile remain separate manual startup/style checks before release.

<a id="obs-003"></a>
## OBS-003 — Single-artifact Obsidian delivery

The [December compaction](runtime-compaction.md) reuses Pica through the
CommonJS entry of image-blob-reduce, emits normalized gzip for both font
binaries and packs the OBS-013 ranges and OBS-032 path indices. Upstream
builds keep their own asset and chunk boundaries. Keep these changes scoped
to the production Obsidian IIFE until upstream supplies an equivalent bundle.

**PR #491:** Crowdin's expanded translations pushed the plugin to 5,259,152
bytes, above its unchanged 5 MiB target. The production Obsidian builder omits only empty
translations and strings identical to their English fallback; upstream `t()`
already returns that same fallback. Source JSON, all languages, English and
completion percentages remain unchanged. ESM and original development JSON
source maps are unaffected.
The plugin becomes 5,218,572 bytes. Fifty-seven compaction cases and four
non-Latin toolbar labels in both actual artifacts protect the equivalence.
There is no new runtime dependency, inflater or asset boundary. See
[measurements and acceptance](pr-491-merge-review.md).

**PR #483 (2026-11-13):** The new minimap uses upstream's main-thread fallback directly when the evaluated artifact has no import.meta.url. ESM retains worker support; no runtime chunk/network fetch is added. See [review](pr-483-merge-review.md).

**Retain.** [buildObsidianPackage.js](../../scripts/buildObsidianPackage.js) and [obsidianEntry.ts](../../packages/excalidraw/obsidianEntry.ts) create one function-evaluable IIFE plus CSS per environment. The builder aliases workspace sources, externalizes private React/ReactDOM/JSX references, exposes `ExcalidrawLib`, disables runtime `import.meta.url` use, embeds required assets/fonts, resolves lazy CJK paths, and cleans only its own output directory. The entry adds Obsidian-only CSS without making it part of upstream's normal entry. Production/development source-map policies differ intentionally. [subset-main.ts](../../packages/excalidraw/subset/subset-main.ts) disables the external worker path.

`P: PackageManager.ts` evaluates the shared runtime and leases it to views; its assumptions are not satisfied by upstream's chunked ESM output or by a renamed UMD artifact. Required filenames, offline behavior, lexical React bindings, and prepack sequencing are specified in [contracts](contracts.md#artifact-contract). Keep the build isolated. Worker support alone does not make the worker override obsolete: an inline/blob worker would need a new offline/CSP/one-artifact design and validation. **Gate:** V01, V03, V06, V11. No generated output was built or inspected in this audit.

<a id="obs-004"></a>
## OBS-004 — Declarations and build-time dependency boundaries

PR #512 adopts the standalone utils declaration finalizer. The utils
TypeScript configuration explicitly emits the fork's `obsidianExport`
adapter declarations so all four legacy exports remain typed in standalone
consumers. See the [merge review](pr-512-merge-review.md).

**Review and narrow.** [tsconfig-types.json](../../packages/excalidraw/tsconfig-types.json) emits declarations into `types/`, unlike inherited package export entries pointing into `dist/types/`. Its aliases, target, JS inclusion, and exclusions also differ from the upstream declaration path. Other differences are the explicit sibling easing-function inclusion, base-project exclusions, a Buffer/ArrayBuffer assertion in `data/encode.ts`, exported `UnbrandForValue`, and a local branded-type identity implementation in [math/range.ts](../../packages/math/src/range.ts) to avoid a runtime common/math cycle. `index-node.ts` also supplies the fork's required rawText field.

Consumers include plugin imports/ambient declarations and normal ESM consumers, not just the IIFE. Do not call the declaration layout correct merely because a source typecheck passes. Verify all `exports.types` targets inside an actual tarball, module resolution from a clean consumer, and absence of unintended compiled-JS input under `dist/` in the separate type config. The math change is an upstreamable dependency-graph fix rather than inherently Obsidian behavior. Restore upstream implementation only when its import graph no longer recreates the cycle. **Gate:** V01, V02; F02, D16.

<a id="obs-005"></a>
## OBS-005 — Common host capability registry (protocol 1)

**Retain.** [commonObsidianHost.ts](../../packages/common/src/commonObsidianHost.ts) holds a version-checked structural adapter with token-based, idempotent, stale-safe disposal. [commonObsidianUtils.ts](../../packages/common/src/commonObsidianUtils.ts) supplies standalone defaults and normalizes invalid UI mode values. Capabilities cover device/platform flags, desktop/per-form-factor UI preference, maximum canvas dimensions/area, and contrast highlight color. `common/index.ts` exposes the boundary.

`P: src/core/managers/obsidianCommonHostAdapter.ts` implements this from live plugin/device information and settings; `PackageManager.ts` registers it. Upstream has editor-interface and renderer primitives but no Obsidian capability contract in this snapshot. Keep plugin classes and globals out of common/element internals. Add generic upstream hooks where appropriate, then let this adapter provide host policy. A future protocol change requires coordinated registration/disposal tests and the consumer handoff, not an unversioned assumption that package and plugin always match. **Gate:** V02, V03, V07, V09.

<a id="obs-006"></a>
## OBS-006 — Excalidraw host service registry (protocol 3)

**Plugin #3019:** protocol 3 adds the `lucide` action with a caller-supplied
editor ID. Existing actions and Mermaid loaded/api semantics remain unchanged.
The plugin resolves the exact API identity and guards insertion itself; no view
or plugin instance is stored in this shared registry. Protocol-2 consumers fail
fast. The canonical generated declarations and focused structural-host tests
cover forwarding and rejection; durable integration awaits a matching published
package and plugin dependency update.

**PR #475 (2026-10-27):** Protocol 2 and public loaded/api remain unchanged with Extras Mermaid component 3.0.0. The plugin now validates its real producer/adapter/bridge against generated local declarations before runtime artifact copying, in addition to the installed-package prebuild gate. Both lanes pass; no duplicated status contract. See the [PR #475 review](pr-475-merge-review.md).

**PR #472 (2026-10-21):** `ObsidianMermaidService` explicitly retains the existing
`{loaded, api}` host/public-loader contract while upstream dialog state uses
`status`. No protocol or consumer change. See the [merge review](pr-472-merge-review.md).

**2026-10-23 integration correction:** The plugin's duplicated ambient adapter
and loader type incorrectly followed the upstream UI type after publication.
They now derive from the published fork declarations; a consumer prebuild
contract test catches that drift. The host/dialog separation remains required,
with no fork runtime or protocol change. Published 0.18.144 type/build and
Windows real-Extras main/popout evidence is in the review's correction section.

**Retain.** [obsidianExcalidrawHost.ts](../../packages/excalidraw/obsidianExcalidrawHost.ts) is the analogous version-2 boundary for settings, vault font loading, shared Mermaid, semantic commands, translations, and inline link suggestions. [obsidianUtils.ts](../../packages/excalidraw/obsidianUtils.ts) turns settings into focused accessors. Services that need a host fail explicitly; settings have defined standalone defaults. Registration does not import Obsidian or the plugin.

`P: src/core/managers/obsidianExcalidrawHostAdapter.ts` reads settings at call time, translates `anyFile`/`LaTeX`/`card` into plugin actions, and attaches the plugin's suggester. Keep synchronous settings live after registration; avoid snapshotting them or passing the whole plugin object. The remaining laser-pointer global is **not** covered by this registry and is separately recorded under OBS-028/F03. Generic typed callbacks are a useful upstream direction; simply removing the adapter would break text input and host services. **Gate:** V02, V03, V04, V06.

<a id="obs-007"></a>
## OBS-007 — Public props, imperative methods, and library exports

[PR #519](pr-519-merge-review.md) The legacy raster entry points now share numeric sizing. PNG delegates to upstream for native encoding, tiled fallback and scene embedding. The public signatures and direct configureCanvas hook remain available.

**PR #485 (2026-11-15):** Preserve getActiveTextElement's exported two-argument
declaration with a default map; upstream internal calls supply the current scene
map. Source and packed-consumer checks protect both forms. See [review](pr-485-merge-review.md).

**PR #469 (2026-10-20):** Upstream RenderEnvironment is an additive root/type export. Public legacy exports and imperative host methods remain; the legacy raster viewport hook now supplies its actual scale to both scene and render configuration. [Merge review](pr-469-merge-review.md).

PR #468 preserves legacy public export signatures in fork-owned obsidianExport.ts and adds upstream exportScene. Root and utility clipboard entry points accept both old flat and new data/config options. Plugin constants, package validation, EA exports and community scripts retain their interface. No host protocol change. See [merge review](pr-468-merge-review.md).

**Preserve public contracts; simplify internals.** [types.ts](../../packages/excalidraw/types.ts), [index.tsx](../../packages/excalidraw/index.tsx), and [App.tsx](../../packages/excalidraw/components/App.tsx) expose the fork's hooks, early state, webview/diagram/menu controls, history operations, view/layout helpers, image readiness, selection/z-order/geometry methods, and additional library exports. The complete extension list and callback semantics are in [contracts](contracts.md#component-extension-surface).

Direct consumers are `P: ExcalidrawRoot.ts`, `ExcalidrawView.ts`, `ExcalidrawAutomate.ts`, `src/constants/constants.ts`, `EmbeddedFileLoader.ts`, and public script/type documentation. Public exports such as `getEmbedLink` and `registerFontsInCSS` have no current direct plugin runtime call found, but do have exposed declarations/documentation; they are not deletion-safe. Many extra exports re-export **unchanged upstream algorithms**, not bespoke algorithms to remove. Upstream already has `setViewport`, `getEditorInterface`, `renderEmbeddable`, and other generic APIs. Prefer making old entry points thin wrappers around them while preserving parameters, timing, selection, and return values. `AppClassProperties.setSelection` is an internal App helper, not an added member of the published imperative object. **Gate:** V02–V05, V08–V10; D05, D06, D09.

<a id="obs-008"></a>
## OBS-008 — Host AppState and synchronous initialization

**Minimize, preserving host state.** [appState.ts](../../packages/excalidraw/appState.ts) adds palette, link opacity, custom pens/current stroke/reset snapshot, pinned scripts, gesture/context flags, grid direction/colors, highlight-search flag, dynamic styles, frame role/colors, and marker rendering flags. It retains numeric `currentItemStrokeWidth` beside upstream's width key and sets default `exportScale` to 1 rather than device pixel ratio. Storage rules explicitly keep most host-only options out of browser/server/export persistence; the legacy width and current frame role have browser storage entries. `actionClearCanvas` preserves a selected subset of host configuration. Zoom is no longer excluded from the observed UI state, and LayerUI memoization reflects it.

`App` spreads `initState` into constructor state. `P: ExcalidrawRoot.ts` supplies the same starting appState through both `initialData` and `initState`; later settings/theme/pen paths update state through the imperative API. Upstream `initialData` is a credible replacement only after verifying **first-render/async restore timing**, not merely matching object contents. Export scale is also a candidate for host initialization instead of a global default. Preserve arbitrary script-supplied stroke widths and clear/reset semantics. **Gate:** V02, V03, V05, V07, V09; D07, D11.

<a id="obs-009"></a>
## OBS-009 — Raw Markdown text lifecycle

PR #497 removes explicit clipboard raw-source assignments. The text factory reads unwrapped `originalText` for initial paste and split output, preserving editable Markdown and saved data. See [merge review](pr-497-merge-review.md).

**PR #491 (2026-11-19):** Adopt upstream window-blur continuation, remote text
reconciliation and deleted-text/unmount cleanup. When an external scene replaces
the followed text, the existing `onBeforeTextEdit(element, true)` callback must
still supply the editable source; upstream `originalText` can be only its parsed
label. A mounted-editor negative control reproduces the source loss. Keep the
small fingerprinted callback at that new upstream update point, including its
standalone fallback. Local drafts remain authoritative until submitted. No new
prop, protocol or saved field. See [review and acceptance](pr-491-merge-review.md).

**PR #485 (2026-11-15):** Upstream anchor-based editor placement replaces the
two local unconditional width-rounding overrides. Growing text retains upstream
rounding; wrapping text and bound paste preserve fractional widths. Raw Markdown,
host suggestions, caret theme and tray/mobile panel editing remain. Pixel and
caret-zoom regressions cover full/tray/compact and fractional device scales;
[the review](pr-485-merge-review.md) records native/platform acceptance separately.

**PR #475 (2026-10-27):** Adopt upstream label/binding metrics and skeleton placement; preserve rawText, legacyTextWrap and Markdown history/link ownership. The mounted host-metrics regression and Windows main/popout text history checks pass. No source-field migration or label customization is retired. See the [PR #475 review](pr-475-merge-review.md).

**PR #469 (2026-10-20):** Raw Markdown source remains on measured placeholders, frame labels and transformation-created text. Upstream environments flow through measurement/wrapping without replacing the text/link host callbacks or saved representation. [Merge review](pr-469-merge-review.md).

**Retain saved-data compatibility.** [obsidianText.ts](../../packages/excalidraw/obsidianText.ts) and [App.text.ts](../../packages/excalidraw/components/App.text.ts) separate raw Markdown from parsed display/original text before editing and submission, recalculate dimensions, and coordinate link synchronization. Factories, conversion, clipboard, search placeholder text, embed placeholders, fixtures, and restore preserve `rawText`; `hasTextLink` is independent of an explicit link. Upstream's supplied restore path explicitly deletes legacy rawText, so taking that side loses an active host contract. `legacyTextWrap` in [textElement.ts](../../packages/element/src/textElement.ts) preserves old ellipse/diamond text geometry.

PR #511 preserves internal wrapping for legacy whole ellipses and diamonds.
Once a legacy ellipse becomes a pie slice, the outside label uses upstream
width and height. The flag stays with the element so it still applies if the
ellipse becomes whole again.

`P: ExcalidrawView.ts` implements the callbacks and raw/display workflows; plugin scene-data parsing, Markdown links, and scripts depend on stable element content. WYSIWYG attaches the host inline suggester, closes it on submission, adjusts caret and scaled width, and recognizes host panels to avoid ending editing prematurely. Upstream `originalText` alone is not an equivalent representation of raw Markdown plus rendered content. Keep the helper boundary and all creation/restore paths aligned. A migration would need explicit legacy-file fixtures and round-trip guarantees, not a field rename. **Gate:** V04, V08, V10.

Issue [plugin #2976](https://github.com/zsviczian/obsidian-excalidraw-plugin/issues/2976) makes scene `rawText` authoritative after undo/redo while the plugin refreshes its stale Markdown cache on submission. `AppText.handleTextWysiwyg` snapshots the element before raw-source preparation; `restoreObsidianTextAfterEditing` restores it only if all non-metadata properties match after submission. This prevents a raw/parsed presentation round trip from creating a version-only history delta that clears redo. Real source, geometry and link changes retain normal history. The plugin callbacks cannot suppress the component's version-only delta themselves; upstream has no host Markdown preparation step. No public callback, host protocol, or saved-data field changes. Focused component tests and the Windows native 16-case raw/parsed, keyboard/toolbar matrix pass, including `[[link]]]` and aliased links; physical mobile, macOS, popout and bound-text coverage remain manual gates. See the [validation checkpoint](validation.md#issue-2976-text-edit-history).

<a id="obs-010"></a>
## OBS-010 — Obsidian links, suggestions, and link presentation

PR #512 detects touch and pen at the editor container before the interaction
handlers run. The existing disabled element-link actions and hidden hyperlink
picker entry still apply. The plugin handles link opening through its existing
callback. The native grouped-link flow passed in Obsidian.

**PR #486:** Adopt upstream retained-container W behavior. Transfer explicit
links only when W actually removes its generated container; retained containers
keep ownership, and rebind merges links added to freed text. Raw Markdown and
undo transactions remain intact. See the [review](pr-486-merge-review.md).

**Retain, review broad URL exceptions.** [Hyperlink.tsx](../../packages/excalidraw/components/hyperlink/Hyperlink.tsx) attaches the host suggester, listens for native input mutations, adds the mobile host search action, and suppresses upstream element-link UI. Link handles, tooltips, hit testing, and icon rendering also recognize `hasTextLink`; hover is forwarded to the plugin. Bound-text actions move/merge links onto containers instead of leaving duplicate ownership. [common/url.ts](../../packages/common/src/url.ts) accepts empty values, extracts an embedded HTTPS URL, and bypasses sanitization for `data:text/html`.

`P: ExcalidrawRoot.ts` supplies `onLinkOpen`, `onLinkHover`, and mobile `insertLinkAction`; `ExcalidrawView.ts` handles Obsidian navigation/hover. Upstream `onLinkOpen` is reused, not a fork invention. Data-HTML acceptance and broad same-origin embedding are capability/security decisions, not safe generic sanitizer improvements; move host-specific resolution behind a typed policy/render callback where equivalence can be proven. `hasTextLink`, raw text, link preview, and container-link behavior must survive any UI migration. **Gate:** V04, V06, V08; D12, F03.

**PR #465 ownership update (2026-10-12):** legacy bind/wrap actions and new W wrapping share upstream extracted helpers, which retain the original link move/merge rule through fork-owned `mergeObsidianElementLinks` in obsidianText.ts. New AppWrap deletes/restores containers; fingerprinted transfer points move explicit links to surviving text and back, within upstream's undo transaction. Two mounted tests fail before this preservation and pass afterward. Raw Markdown, shape/arrow binding and public host hooks remain unchanged. See the [review](pr-465-merge-review.md).

<a id="obs-011"></a>
## OBS-011 — Drop and paste interception

PR #497 uses upstream one-element paste for ordinary text. The Obsidian host still sees separate Markdown link/image lines before its deferred processing, and still receives parsed files as the third paste argument. See [merge review](pr-497-merge-review.md).

**PR #471:** Upstream's separate loader-script filtering is adopted verbatim;
file-aware host interception, cancellation and raw Markdown remain unchanged.
Native Instagram embed-code paste is checked independently of the older failing
React clipboard harness. See the [merge review](pr-471-merge-review.md).

**Retain.** [App.clipboard.ts](../../packages/excalidraw/components/App.clipboard.ts) passes parsed files as a **third** `onPaste` argument before native insertion. `App` invokes/awaits `onDrop` and stops the upstream path only when it returns `false`; thrown errors are caught/logged. [data/blob.ts](../../packages/excalidraw/data/blob.ts) tolerates a missing `DataTransferItem`, which occurs for host tab drags. Text paste also retains raw text and adjusts font sizing.

PR #499 adopts the remembered split/join choice for ordinary desktop text.
The Markdown import branch retains per-line source, layout, and the host's
deferred link/image conversion regardless of that choice. The Obsidian phone
toolbar keeps the existing one-time split action. See the
[merge review](pr-499-merge-review.md) for browser and native verification.

`P: src/view/managers/DropManager.ts` and `ExcalidrawView.ts` handle vault files, host draggables, and the public EA `onDropHook`; `ExcalidrawRoot.ts` wires these callbacks. The supplied upstream onPaste contract lacks the file list and there is no equivalent onDrop prop. A plugin DOM listener is not automatically equivalent because payload availability, await/cancel behavior, and insertion ordering matter. The difference in `data/filesystem.ts` is only a TODO/newline, **not** an alternative file-open implementation. **Gate:** V04, V06; D01 for that unrelated comment.

<a id="obs-012"></a>
## OBS-012 — Element IDs and restoration compatibility

**Retain, with restoration behavior independently testable.** [random.ts](../../packages/common/src/random.ts) introduces an eight-character alphanumeric ID. Factories and duplication use it selectively for Markdown-addressable text/linked and other applicable elements; line/freedraw and some duplicate paths still use upstream IDs. Do not describe it as a global replacement of every ID. [restore.ts](../../packages/excalidraw/data/restore.ts) also defaults fork fields, retains the Mermaid tool, does not import legacy image `strokeSharpness` into roundness, permits Local Font picks without static metadata, and warns rather than errors on malformed restoration.

Its added `pruneOrphanGroupIds` counts nondeleted group members and removes groups with at most one such member, including group IDs found on deleted elements. This is a distinct repair policy, not just rawText support. Consumers are `P: src/shared/ExcalidrawData.ts`, scene-data utilities, EA element creation, and saved vault drawings. Upstream has restoration and group repair but identical semantics were not established here. Any change must preserve block/element references, deterministic restore expectations, deleted-element/undo behavior, and old drawings. **Gate:** V04, V08; no blanket ID or restore cleanup authorized.

<a id="obs-013"></a>
## OBS-013 — Local fonts and host font loading

**Unified font management (2026-12-01)** gives the Obsidian host control over
remote preview admission, built-in font bytes and external SVG inlining.
The host reuses the lazy WOFF2 codec and the unchanged upstream compatibility
catalog. These hooks are optional and preserve standalone defaults. See the
[font host hooks](unified-font-host-hooks.md).

The Obsidian picker uses the same curated catalog to mark vault fonts and
Google Fonts outside the shared set with the existing menu badge. The plugin
owns availability and storage. Its local-font native scenarios cover custom
fonts alongside unmarked bundled and compatible Google fonts in both windows.
When the provider marks a scene font unavailable, the picker preserves the
selection and shows **Using fallback**. The host can offer recovery for the
selected family through the existing footer.

**PR #502 (2026-12-01)** adopts upstream providers, lazy registration and CSS
names for new vault fonts. A paired Obsidian host migrates the former fourth
font to its original vault file as the first default pick. Missing vault files
use fallback text, retain the saved font identity and can recover after sync.
The old numeric registration remains callable by previously released hosts.
The [review](pr-502-merge-review.md) traces document loading, fonts and SVG export.

**PR #471 (2026-10-20):** Adopt upstream worker FontFaceSet loading while retaining
host Local Font registration/loading exclusions, Helvetica guard and unrelated-font
filtering. The public loader accepts both its existing Document argument and the
new FontFaceSet form. No font identity/protocol change or retirement. Focused
ownership/compatibility tests and validation limits are in the [review](pr-471-merge-review.md).

**PR #500 (2026-11-27):** Adopt upstream WOFF2 vector cleanup in the shared
codec loader. Bundled and vault WOFF2 exports still use the fork's offline
main-thread subsetting path. Non-WOFF2 data fonts and Markdown-image CSS
retain whole-font data where previously used. See the [font path review](pr-500-merge-review.md).

**PR #469 (2026-10-20):** Upstream now prewarms the actual current item font through each editor document, superseding the empty-scene-only Excalifont preload. Local Font identity/replacement, host-font filtering and public font helpers remain. [Merge review](pr-469-merge-review.md).

**Retain.** Local Font numeric ID **4** is a persistent/public identity, not a spare upstream font slot. [Fonts.ts](../../packages/excalidraw/fonts/Fonts.ts) exposes registration/loading helpers, allows local-font replacement, filters unrelated host font loads, and ensures an empty scene can load the welcome font. It avoids registering/checking the changing local face like ordinary static fonts. [ExcalidrawFontFace.ts](../../packages/excalidraw/fonts/ExcalidrawFontFace.ts) asks the host for vault fonts first, accepts whole-face CSS data, and supplies `getContentLegacy`. `obsidianUtils.ts` exposes metrics, family enumeration, local registration, scene font loading, CSS registration/definitions, and filename-based vault delegation.

PR #477 / plugin #3022: `getCSSFontDefinition` respects `metadata.local`, returning no font-file CSS for system fonts such as Helvetica. The maintainer authorized this fix after the native Markdown-image test reproduced an empty-source fetch diagnostic. Independent source cases protect both the system-font path and unchanged bundled-font embedding; native validation uses Helvetica frontmatter.

`P: src/shared/EmbeddedFileLoader.ts` and `src/core/settings.ts` actively call `getCSSFontDefinition`, which uses `getContentLegacy`; `src/constants/constants.ts` exposes its library binding. Its name is **not** evidence of obsolescence. `registerFontsInCSS` itself is publicly declared/documented even though no current plugin runtime call was found. Required fonts/Assistant are bundled by OBS-003; CJK is the deliberate lazy-path exception. The four added comments in `fonts/fonts.css` do not implement bundling and can be retired independently. Browser-specific checks, global document use in legacy CSS registration, and empty-scene behavior need targeted coverage rather than wholesale reversion. **Gate:** V01, V03, V04, V06; D01, D05.

<a id="obs-014"></a>
## OBS-014 — Custom pens and highlighter rendering

PR #506 replaces Rough.js in the editor with Sloppy. The existing named pen
fills, including dots, dashed and zigzag-line, retain their saved values and
dedicated renderer implementations. The freehand path and highlighter
composition remain fork-owned. See the [merge review](pr-506-merge-review.md).

**PR #469 (2026-10-20):** Upstream owns the exception-safe canvas structure. Custom pen fills/outlines use its environment path factory; the separate highlighter canvas receives the owning environment and DPI. Persisted pen/highlighter metadata is unchanged. [Merge review](pr-469-merge-review.md).

**Retain saved stroke semantics.** [obsidianTypes.ts](../../packages/excalidraw/obsidianTypes.ts), [freedrawPath.ts](../../packages/element/src/freedrawPath.ts), and [easingFunctions.ts](../../packages/element/src/easingFunctions.ts) implement pressure, easing, cap/taper, outline/background, and custom-pen settings. `App` captures options in element `customData`, handles constant pressure, inserts highlighters behind content, and renders a separate underlay. Static/new-element/SVG renderers preserve matching output and dark-mode colors. Generic freedraw-mode controls are suppressed for custom strokes. `actionFinalize` avoids forcing a freedraw loop closed.

`P: src/types/penTypes.ts`, plugin pen utilities/UI, and `ExcalidrawView.ts` supply presets/current stroke/reset state; existing drawings persist stroke options. Upstream already supports freedraw, pressure, and stroke variability, but that is not equivalence to this saved custom options schema or highlighter layering. Retain the isolated stroke implementation and keep narrow renderer calls; evaluate generalizable features upstream without reinterpreting old stroke data. API width compatibility is separately OBS-026. **Gate:** V05, V09, V10, including canvas/SVG parity and overlapping translucent strokes.

<a id="obs-015"></a>
## OBS-015 — Marker frames and frame presentation

[PR #519](pr-519-merge-review.md) The shared restoreExportElements path filters markers for previews and final rendering. Keep frame label raw text and colors, SVG metadata filtering and original editable PNG scene IDs.

**Frame-drag performance (2026-11-19):** The upstream group selector reselected
the same group once per candidate member while calculating frame highlights.
A call-local guard skips groups already selected, retaining group editing,
partial enclosure and marker behavior. This is a general upstream-candidate
fix; no public API or saved-scene change. See
[the scoped investigation and validation](frame-drag-group-selection.md).

**PR #491 retirement:** Upstream accepted the guard and three focused tests in
excalidraw/excalidraw#12692 (`2c3dcc06e`). `packages/element/src/groups.ts` now
matches that upstream file byte-for-byte; remove its fingerprint and active
file-ledger row. Keep OBS-015 active for marker semantics and retain the four
independent regressions, which additionally protect partial enclosure and marker
exclusion. No public API, serialized state or selection algorithm changes beyond
the accepted upstream implementation. See [merge review](pr-491-merge-review.md).

**PR #486:** Adopt upstream interior/near-edge/group discovery and frame stacking
without changing actionFrame. Existing marker exclusion/target guards and marker
naming remain at their existing owners. Source and actual-artifact regressions
protect marker non-membership beside newly discovered ordinary-frame children.
See the [review](pr-486-merge-review.md).

PR #468 moves marker exclusion into the shared export preparation used by upstream exportScene, preserving custom label color/rawText and disabled marker decorations. Global frame colors now travel through explicit export config. SVG metadata exclusion remains; legacy PNG metadata is unchanged. See [merge review](pr-468-merge-review.md).

**Retain, fix a separate export defect.** Factories assign sequential padded frame names and retain `frameRole: "marker" | null`. Marker frames are outlines/regions, not containers: frame membership, hit detection, creation, resize, and `actionToggleFrameRole` keep them from capturing members; converting to marker releases existing members with undo support. Rendering supports independent marker-name/visibility flags, dashed marker outlines, and global/per-frame stroke/fill/name colors. Export explicitly filters marker frames and disables marker rendering, including in embedded exported scene data.

`P: src/shared/Dialogs/InsertPDFModal.ts`, frame/slideshow utilities, and `ExcalidrawAutomate` workflows use marker regions. Standard upstream frames capture/clip content and do not supply this role contract. Do not migrate by treating marker frames as ordinary frames. The prior actionFrame theme echo is retired by PR #465 after upstream supplies the complete appState. In `staticSvgScene.ts`, frame `stroke-width` incorrectly reads a **fill color** before its numeric fallback; that is F01, not evidence that all frame customization should go. **Gate:** V08, V09, V10; existing role test checks membership and undo, not full export parity.

**PR #465:** all three marker membership/resize guards remain unchanged while upstream fixes ordinary frame edge inclusion, clipping and cut. actionFrame.ts now matches upstream: its full appState spread retains theme, and the removed scene factory argument was inert because that action creates only ordinary frames. The marker drawing factory/caller and naming behavior remain. Main/popout W, marker resize/name, framed PNG export and Delete/Cut probes pass; see the [review](pr-465-merge-review.md).

<a id="obs-016"></a>
## OBS-016 — Webviews, rich embeds, and embed magnification

**PR #524:** Retain the host renderer, desktop guest fallback, provider routes,
embed lookup and magnification. Generated HTML, including Automate's
`addIFrame(..., html)`, now mounts in the restricted upstream data iframe.
HTML data links remain a separate host-rendered embeddable path. See the
[merge review](pr-524-merge-review.md) for the saved-scene and platform effects.

**Plugin #3048 / PR #3052:** Desktop YouTube videos and playlists now bypass
the guest-webview branch and use the existing upstream iframe, as Vimeo already
does. The Obsidian wrapper URL, sandbox, permissions, scene scale and public
contracts remain unchanged. Four real-editor cases and both built browser
artifacts cover provider routing and trusted nested cross-origin fullscreen at
two zoom levels. Windows Obsidian 1.15.1 main/popout offline iframe fullscreen,
viewport geometry and trusted player exit pass. The paired complete checkpoint
passes 1,023 portable and 468 native cases; the final plugin-only keyboard
follow-up has separate focused evidence. Real YouTube playback, physical Escape
and physical mobile remain distinct checks; see [validation](validation.md).

**PR #471:** Adopt upstream Instagram post/reel normalization and portrait bounds.
Existing HTML-data, YouTube routing, webview, magnification and same-origin
customizations remain; this provider addition does not supply their replacement.
See the [merge review](pr-471-merge-review.md) for coverage and platform limits.

**Retain with explicit boundary/security review.** [element/embeddable.ts](../../packages/element/src/embeddable.ts) adds data-HTML embedding, Obsidian YouTube wrapper routing on desktop/iOS, and unconditional same-origin allowance where upstream is selective. `App` tries the host `renderEmbeddable` path, then chooses webview or iframe with special handling for srcdoc/generated and Vimeo cases. It exposes embed-node lookup, forced rendering of offscreen embeds, and an active-embed menu. Embedded element scale changes DOM content resolution/magnification independently of its scene bounds; canvas border/SVG dimensions and radius/padding accommodate it.

`P: ExcalidrawRoot.ts` passes `renderWebview` on desktop, custom embeddable content, and menu rendering. Plugin vault/PDF/media cards and export workflows consume the behavior. Upstream already supports custom `renderEmbeddable`; a host-owned fallback renderer is therefore a plausible migration, but must cover visibility, srcdoc/video, focus/lifecycle, scaled snapshots, and PDF gestures. Broad `allowSameOrigin` is not needed merely because the host can render one trusted embed: narrow it by capability and document trust decisions. No exploit was tested or asserted here. **Gate:** V03, V06, V09, V10; D12.

<a id="obs-017"></a>
## OBS-017 — Image loading, replacement, and migration readiness

**PR #469 (2026-10-20):** Upstream supplies the retained editor image factory. Keep cancellation, stable-ID replacement, trusted-SVG call scope, the post-await unmount guard and awaitImageFiles; factory equivalence alone does not supply these migration contracts. [Merge review](pr-469-merge-review.md).

**Retain.** [element/image.ts](../../packages/element/src/image.ts) accepts an image factory so decoding occurs through the editor's owning `Window.Image`; pending promises carry cancellation. `App` handles image-cache cancellation on pending-image replacement/unmount, stops late post-decode mutation after unmount, and adds `awaitImageFiles`. That method waits on the relevant currently pending cache promises using settled results; it is not a promise that every future image decode or final canvas paint has completed. Binary file records retain source `name`, support forced replacement of an existing ID, and accept a call-scoped trusted-SVG normalization bypass.

`P: ExcalidrawView.ts` uses `awaitImageFiles` and `skipSvgNormalization` in migration batches; plugin asset loading depends on refreshed bytes at stable file IDs. The bypass is a `ReadonlySet<FileId>` argument, **not persisted trust metadata**. Upstream addFiles and ownerDocument support do not supply equivalent replacement/readiness behavior in these snapshots. Keep the public array addFiles form compatible. Test cancellation, rejection, existing IDs, SVG treatment, and popout closure mid-load; avoid a global cache flush that harms other mounted roots. **Gate:** V03, V06, V10, V11.

<a id="obs-018"></a>
## OBS-018 — Image inversion, canvas limits, and export fidelity

[PR #519](pr-519-merge-review.md) Obsidian file, vault and automation PNG exports can tile above 4096 pixels per side through the same exportScene pipeline. A browser regression checks canvas allocation, seams and editable metadata. Existing CLI safeguards and the separate screenshot path still apply.

The tiled PNG encoder reports the resolved dimensions, scale, and violated size
limit in the existing `CANVAS_POSSIBLY_TOO_BIG` error. The plugin logs that
error along with the requested scale and export target. The PNG regression
exercises scene area, output area, and edge limits before rendering starts.

The Obsidian desktop download dialog can confirm exports over 1 billion output
pixels and request up to 4 billion. The encoder asks with the resolved dimensions
before drawing any tiles, then reports progress and obeys cancellation. The
standalone dialog, clipboard, and exports without host approval keep their
existing policy. The legacy adapter regression covers approval, refusal at the
new limit, and cancellation after a band starts encoding.

PR #508 adds display-scale choices to the standalone image export dialog.
Obsidian keeps its 1× editor default and independent granular export control.
See the [merge review](pr-508-merge-review.md).

**PR #469 (2026-10-20):** SVG measurement and creation follow upstream config.environment, including its reverted measured frame/embed paths. Preserve host inversion/canvas limits, markers/palettes and legacy export geometry/compositing. See the exact-build comparison and its limits. [Merge review](pr-469-merge-review.md).

PR #468 retains the public legacy export calls through fork-owned obsidianExport.ts adapters and one upstream renderer; root/utility exports retain both clipboard shapes. Independent viewport/scale and native rounding remain compatible through a narrow environment hook. Exact SVG/image-symbol markup and seeded PNG pixels match live before/after fixtures; plugin export-link filtering/rewriting/hook coverage passes. See [merge review](pr-468-merge-review.md).

**Retain saved render metadata.** Element/canvas/SVG renderers use host canvas area/dimension limits, PDF/SVG-with-bitmap metadata, SVG dark-mode opt-out and bitmap inversion flags, and a device-specific iOS workaround rather than only upstream Safari detection. SVG symbol IDs distinguish images with different inversion modes and crops, preventing incompatible render variants from sharing the same symbol. Frame/pen/scale data is forwarded through the corresponding render configs.

`P: src/shared/EmbeddedFileLoader.ts`, `src/shared/ImageCache.ts`, PDF utilities, and element custom-data utilities produce or preserve the metadata. A universal dark-mode filter would not match mixed bitmap/vector/PDF assets. Upstream already renders images and SVG; retain only the host-specific transformations around that pipeline. Keep signed scale, cropping, PDF rotation, large-canvas fallback, and dark/light canvas/export results consistent. Actual device limits come from the adapter, not from assuming all current browsers share a limit. **Gate:** V06, V09, V10; no environment-specific limit claim was independently benchmarked.

PR #463 adopts upstream's single-bitmap faded/clip crop rendering while retaining host canvas limits, inversion flags/iOS handling, custom pen/frame rendering and iframe scale semantics. No saved metadata or export contract changes. See the [merge review](pr-463-merge-review.md) for source and main/popout evidence.

<a id="obs-019"></a>
## OBS-019 — Teardown and shared-cache cleanup

**PR #491:** Adopt upstream `AppText.destroy()` after `app.unmounted` becomes
true. It removes the active textarea and its owner-window listeners without
submitting into the destroyed scene. Preserve the separate PR #485 resize-drag
unmount subscription: destroying a textarea does not stop a resize drag. Image
cancellation, host root ownership and shared-cache policy are also separate
contracts. Source and built-artifact teardown cases are recorded in the
[review](pr-491-merge-review.md).

**PR #469 (2026-10-20):** Adopt upstream AppHost destruction and its ownership-checked interaction cleanup. Keep the existing image cancellation/late-result guard and source-root lifecycle; do not replace plugin migration persistence or source-unmount ordering. [Merge review](pr-469-merge-review.md).

**Review; some code is demonstrably inert.** `App.componentWillUnmount` adds aggressive clearing/nulling of references, canvas/scene-related data, events, and image work, including type-suppressed assignments. Focus/visibility guards and deferred callbacks interact with this teardown. These changes support `P: PackageManager.ts`/view-root migration in a shared runtime, but the amount of manual nulling is not itself proof of effective cleanup. Some guards still query a document-wide `.excalidraw`, not the particular root.

PR #518 retires the inert `Object.values(elementWithCanvasCache)` loop in [ShapeCache.destroy](../../packages/element/src/shape.ts). A Node probe confirmed the `WeakMap` entries stay present through the enumeration. Keyed deletion and the shared cache lifecycle remain as upstream implements them. Test teardown through repeated main/popout migration and late callbacks before retiring any non-inert cleanup. Test-hook suppression is a separate validation problem under OBS-033/F04. **Gate** V03 and V11. See [D02](decustomization.md#d02) and the [merge review](pr-518-merge-review.md).

<a id="obs-020"></a>
## OBS-020 — Owner-window animation and scheduling

**PR #469 (2026-10-20):** The complete reactUtils.ts and renderer/animation.ts fork deltas retire: both files now match incoming upstream bytes. Its per-window queues/cancellation and per-instance symbols cover the old owner-scheduler need. Trail offsets and fork-only interaction/highlighter paths remain, so this ID remains active. [Merge review](pr-469-merge-review.md).

**PR #520:** Lasso geometry moves to `LassoPath`, which inherits the existing
`AnimatedTrail.startPath` offset correction alongside the laser tool.
Upstream creates the SVG path in the owning document. The
[merge review](pr-520-merge-review.md) records the translated-pane regression.

**Good upstream candidates, still required here.** [renderer/animation.ts](../../packages/excalidraw/renderer/animation.ts) changes the scheduler from a single global queue into per-window scheduler state; each animation/timer retains its creating scheduler. rAF, timeout, cancellation, idle state, and resets use that ownership. `throttleRAF`, batched throttled React callbacks, pan/scrollbar movement, and animated trails accept/propagate the owner window. InteractiveCanvas uses the supplied owner DPI instead of global `window.devicePixelRatio`. Renderer computed styles are also owner-window based.

`P: PackageManager.ts` can share one evaluated runtime across views in different windows, while `ExcalidrawRoot.ts` mounts a stable ownerDocument per root. The supplied upstream's ownerDocument prop is useful but **does not already include these scheduler changes**. Browser-wide singletons can stall or cross-cancel another window when the main one is backgrounded. Generalize these fixes upstream and retire duplicate fork hunks only when source ownership and cancellation semantics are equivalent. Trail coordinate offsets remain a separate embedded-layout requirement. **Gate:** V03, V11; focused tests assert independent animation progress and schedule/cancel behavior.

<a id="obs-021"></a>
## OBS-021 — Owner-document portals, tooltips, and drag ghosts

The Obsidian font picker prefers vertical placement in a narrow pane so its
body portal stays within the drawing. The properties popover checks focus
in the popup's owning document when it closes.

PR #497 ties the upstream toast timer to its mounted document window. Toast identity and the stable close callback retain upstream duration semantics across renders and replacement. See [merge review](pr-497-merge-review.md).

**PR #496 (2026-11-22):** upstream #12700 owns the identical PropertiesPopover autofocus guard. Its obsolete fingerprint/comments retire; the separate Obsidian body portal, tooltip isolation and migration tests remain. Public/serialized contracts are unchanged. [Review](pr-496-merge-review.md).

**PR #469 (2026-10-20):** The complete colorTopPicksDnD.ts, fontTopPicksDnD.ts and TopPicksDnD/topPicksDnD.tsx deltas retire because upstream now owns the same source-window DOM/styles/timers. Hyperlink ownership follows upstream. Generic tooltip timers/observers/warm state remain document-local because upstream still has one process-wide slot; the Radix bridge remains necessary. [Merge review](pr-469-merge-review.md).

**Retain; upstream generic realm fixes where possible.** [ObsidianRadixPortal.tsx](../../packages/excalidraw/components/ObsidianRadixPortal.tsx) portals selected Radix content to the owning body to escape Obsidian's offset containing block. A `display: contents` bridge carries classes and live CSS custom properties/color; a layout effect avoids stale theme values, and an owning ResizeObserver mirrors hidden tabs without unmounting popup content. Tool, property, dropdown, and modal-origin history controls use that bridge and travelling classes/collision boundaries/outside-click rules.

`Tooltip.tsx` isolates nodes, timers, observers, and warm state per document. Top-picks drag helpers create ghosts, DOMRect, computed styles, listeners, and timers in the source realm. Hyperlink tooltips retain an active owner, but still use a singleton active-tooltip state rather than the generic tooltip WeakMap. `IconButton`/dropdown attribute changes address duplicate tooltips separately from realm ownership. `P: ExcalidrawRoot.ts` and view/popout lifecycle make these requirements observable.

Do not delete the bridge just because upstream offers a portal container: the containing-block, visibility, and inherited-theme problems remain. Generic realm fixes are upstream candidates; a host-specific bridge may remain. Some other touched paths still use global constructors/documents (WYSIWYG, RTL layout, library download); this inventory does not certify complete multiwindow isolation. **Gate:** V03, V07, V11; F03.

<a id="obs-022"></a>
## OBS-022 — Tray layout and host device/UI preferences

PR #511 scopes the tray dropdown placement to the main menu. The shared
dropdown no longer reads LayerUI state, so the pointer menu can render from
App in both Full and Tray. See the [merge review](pr-511-merge-review.md).

PR #503 adopts upstream full and compact regions. The phone library button joins
the wrapping Obsidian actions, pinned scripts and pen controls, so it remains
on the first row when the button list wraps. Each row is centered within the
group. See the [merge review](pr-503-merge-review.md).

Desktop, Compact, and desktop Tray group the Library at the foot of the
scrolling action rail. They share the same top inset and reserve space at
the bottom edge for Help. The rail and Help stay beside the open Library,
including when it is undocked. All three render the upstream regions in
LayerUI, including toolbar folding, Help, Stats, and the canvas navigation
controls. Desktop Tray places the same canvas menu at the bottom, adds its
selection shortcuts there, and opens the upstream element properties just
above it on demand. Left-handed mode moves both Tray controls to the right.
Phone Tray and Mobile retain their separate layouts.

Desktop Tray uses one surface for its footer menu and selection shortcuts,
with matching hover states and neutral resting colors for both menu toggles.
Full, Compact, and desktop Tray use the existing Stats region alongside the
action rail for Properties. It clears the top toolbar and can scroll within the
space above the footer. The rail keeps its full height while Properties is open.
The browser layout fixture checks the Tray footer states, rail height, and
inspector bounds in a narrow pane.

PR #515 adopts upstream toolbar folding priorities in the shared desktop
regions. The fork-specific Image menu and the full Tray tool controls stay in
`Toolbar.tsx`. The folding hook continues to measure and schedule frames in
the editor's own window. The Chromium layout matrix checks folding and folded
tool selection through More tools in Full and Tray on the main window and in
popouts.

The fork-owned `obsidianEditorLayout.tsx` contains mode routing, the sidebar
offset, and the host action rail. `TrayMenu.tsx` owns the relocated desktop
canvas menu. `LayerUI.tsx` connects these to the native regions. The
Obsidian layout and font-search tests live in `tests/obsidian/unit/editorLayout.test.tsx`.

The shared desktop toolbar and its hint keep the same size and position when
switching between Tray and Desktop. The generic dropdown trigger matches
upstream. The Obsidian stylesheet applies Tray button sizing only in the
footer, and the shared hint uses upstream positioning.

PR #497 exposes the same clickable paste split action above the compact, full, tray and mobile toolbars using the existing layout owners. See [merge review](pr-497-merge-review.md).

**PR #483 (2026-11-13):** Upstream flex-based ZoomActions replaces the old trayMode prop/Stack wrappers. TrayMenu now owns the class and right-hand minimap; isFullPanelMode plus compact protects host layout choices. Keep the tray and existing public layout APIs. See [merge review](pr-483-merge-review.md).

**Minimize while retaining the tray.** [common/editorInterface.ts](../../packages/common/src/editorInterface.ts) adds tray styles mode, lets host device/preference override upstream derivation, guards zero-width layouts, permits mobile mode to be disabled, and reduces the sidebar breakpoint. Early returns leave upstream preference derivation/loading bodies unreachable. `App` exposes layout refresh/setter helpers and avoids destructive zero-dimension resize behavior. [TrayMenu.tsx](../../packages/excalidraw/components/TrayMenu.tsx), LayerUI, Actions, MobileMenu, toolbars, dropdowns, and styles implement the top/bottom tray, full shape-action panel, phone preference, stats, pen/library controls, and sidebar offsets. `openMenu: "shape"` and the tray action support it.

`P: obsidianCommonHostAdapter.ts`, plugin settings, `ExcalidrawView.ts`, and `ExcalidrawRoot.ts` supply UI preferences. Upstream already has responsive full/compact/mobile interfaces and `UIOptions.getFormFactor`; those should stay the structural owner rather than be duplicated. They do **not** implement this tray mode. Move what can be represented by public configuration to the plugin and keep only a narrow tray/preference extension. Test phone/tablet/desktop preferences independently of viewport size and touch capability. **Gate:** V03, V07; D08.

2026-10-12 W layout follow-up (#12264): `actionToggleWrap` uses one predicate/keyboard gate: `isFullPanelMode(app)` for full/tray, plus compact/tablet. Only mobile layout is excluded. Four mounted tests configure the typed common host's actual layout preference, including tablet form factor. Existing wrap/link/history behavior remains. The reported tray failure was not reproduced by baseline tests; this checkpoint makes the requested layout policy explicit and corrects mobile availability. See [validation](validation.md).

<a id="obs-023"></a>
## OBS-023 — Host commands and context-menu integration

PR #511 moves menu opening policy into
[AppContextMenu](../../packages/excalidraw/components/App.contextMenu.tsx).
The shared Radix menu renders the existing host JSX ahead of the editor
actions. Plain host buttons remain reachable with Tab and invoke the same
close callback. The component stylesheet now matches upstream. Host button
styles live in [obsidianStylingOverrides.css](../../packages/excalidraw/css/obsidianStylingOverrides.css).
The context menu's scroll container uses the available height that Radix
calculates against the owning drawing pane. The browser layout fixture opens a
long menu in a short pane and scrolls to the final action.
Windows Obsidian exercised these actions in Full and Tray in the main window
and a popout. See the [merge review](pr-511-merge-review.md).

**Plugin #3019:** the same shared image menu now opens the plugin's Lucide
sidepanel, forwarding the initiating `app.id` through protocol-3 `runAction`.
The plugin owns catalog access, SVG conversion, session state, target validation
and grouped insertion. No renderer, resize rule, global plugin lookup or icon
package is added here. Desktop/tray/mobile consumers retain one menu definition.
Host tests cover ID forwarding and rejection of protocol 2; physical touch and
restored/cold-start popouts remain independent gates.

**Retain the semantic integration; reduce UI patch surface.** [ImageMenu.tsx](../../packages/excalidraw/components/ImageMenu.tsx) supplies system-image, vault-file, card, and LaTeX items through host `runAction`/`getLabel`; desktop, tray, mobile, and mobile-overflow menus reuse it. `ContextMenu` inserts host JSX with the current elements/appState/onClose. `AppContextMenu` respects the live host touch preference and per-drawing suppression for pointer gestures. The `M` shortcut opens at the latest pointer coordinates when interaction is enabled and bypasses pointer-specific suppression. Obsidian supplies its own element-copy-link action.

`P: obsidianExcalidrawHostAdapter.ts` and `ExcalidrawView.ts` own the commands/menu content; `ExcalidrawRoot.ts` wires the renderer. Preserve mobile overflow ordering, cancellation of selection, key event realm, and menu close semantics. `renderTopRightUI` and composition slots are existing upstream capabilities worth using for future UI additions, but they are not a direct replacement for pre-action context menu injection or image-tool overflow integration. **Gate:** V04, V07, V09.

<a id="obs-024"></a>
## OBS-024 — Host CSS isolation and dynamic styling

[PR #519](pr-519-merge-review.md) Use upstream radio names. With a registered host, omit the native title to avoid the duplicate tooltip from eb2fd5dd1. Keep dynamic dialog styling, the absolute backdrop and Sass-compatible rule order.

**Consolidate, not blanket revert.** [obsidianStylingOverrides.css](../../packages/excalidraw/css/obsidianStylingOverrides.css) is loaded only through the Obsidian entry and neutralizes host styles for controls, modals, radio inputs, text carets, layouts, embeds/PDF cards, left-handed mode, hidden elements, and mobile safe areas. Other component SCSS/TSX changes adjust icon-fill variables/assets, typography/spacing, pixel versus rem sizes, sidebar/toolbar positioning, hover contrast, and tooltip/modal positioning. Toolbar class names are prefixed to avoid host collisions. `dynamicStyle` propagates from state to the root, Dialog/Modal, and portal containers.

Consumers include `P: ExcalidrawView.ts` theme updates, custom embed renderers, plugin CSS, and Obsidian themes. Pure CSS replacements are plausible candidates to move into the isolated override file; doing so can restore many upstream-owned files without losing host behavior. But portaled elements no longer match trigger-ancestor selectors, so preserve travelling classes, stacking, theme variables, and specificity. Some override selectors escape `.excalidraw` scoping and one rule is marked unused; confirm real DOM and themes before removal. Suppressing a radio `aria-label` needs accessibility justification, not a “theme fix” assumption. **Gate:** V03, V07, V09; D10, F03.

<a id="obs-025"></a>
## OBS-025 — Custom palettes and sticky-note color semantics

**Retain, upstream-compatible where possible.** Host `colorPalette` supplies regular stroke/background/canvas palettes and five top picks. [colorTargets.ts](../../packages/excalidraw/actions/colorTargets.ts) intentionally preserves upstream sticky-note-specific top picks and shared ink; mixed selections use host regular picks. `actionProperties` keeps independently styled bound text unchanged when recoloring a non-sticky container, but maintains upstream sticky single-ink behavior. Bucket and canvas fill use host choices too. ColorPicker treats tray as a full palette, handles missing hotkey mappings/invalid top-pick inputs, outlines light shades, and defaults canvas background to shade zero.

`ColorInput` adds a native color chooser, resolves named colors through `COLOR_NAMES`/tinycolor, and preserves alpha. `P: plugin settings`, `ExcalidrawView.ts`, and EA palette APIs supply these values. Upstream top-pick customization/color targeting is already reused; do not duplicate it or override sticky-note semantics wholesale. The named-color dictionary may be consolidatable with the installed parser after exact alias/alpha tests, but was not proven redundant here. **Gate:** V05, V07, V09; existing colorTargets tests exercise host palettes and sticky/mixed selections.

<a id="obs-026"></a>
## OBS-026 — Font picks, extended sizes, and legacy stroke widths

**PR #502** moves the Local Font icon from the customized list to the shared
upstream catalog. The list implementation is now upstream-identical. The four
default picks, drag-to-pin and custom widths and sizes remain. The optional
`fontPickerFooter` host prop now positions the settings shortcut below the
upstream pin hint and Reset link, retaining their labels, icons and behavior.
Quick search is available in both Full and Tray Mode. The shared picker keeps
its regular text filtering and keyboard behavior when opened from the tray.

The Obsidian stylesheet keeps the five desktop stroke widths on one row as
the drawing pane narrows. The Chromium layout matrix checks this in Full and
desktop Tray at 950, 800, 700, and 600 pixels in main and popout windows.

**Retain compatibility; evaluate UI simplifications.** Constants/FontPicker/tests expand the default top-pick capacity from three to four (adding Lilita One); Local Font has a custom icon. `actionProperties` adds an extra-small size and five stroke widths, and accepts an arbitrary historical numeric width until a key-based choice clears it. Font-size buttons use modifier-driven zoom scaling and Fibonacci/normal size tables; creation/paste call `getFontSize` to preserve that choice. These mode flags are module-scoped, which matters when one runtime serves multiple roots.

`P: src/utils/excalidrawAutomateUtils.ts` explicitly bridges legacy numeric stroke widths, and `ExcalidrawAutomate.ts` reads them. Old drawings and scripts therefore rule out deleting the legacy field just because upstream adopted width keys. Four picks are a UI preference, not an intrinsically different font engine. Prefer upstream configurable counts/sizes when available, but verify reorder persistence, modifiers, caret preservation, and multiple-root behavior. Do not remove font ID 4 under this entry. **Gate:** V04, V05, V07, V11.

<a id="obs-027"></a>
## OBS-027 — Grid, selection, and overlay presentation

**PR #469 (2026-10-20):** Retain grid direction/colors, transparent link icons, text-link affordances and opacity. The new bounded environment cache also keys baked icon opacity, preserving prior compositing instead of sharing another editor setting. [Merge review](pr-469-merge-review.md).

**Minimize around upstream renderers.** [staticScene.ts](../../packages/excalidraw/renderer/staticScene.ts) supports independent horizontal/vertical grid lines, regular/bold colors, dark-mode color treatment, link icon opacity and text-link affordances. Interactive rendering adds host-aware contrast highlights, stronger search-result emphasis, and thinner selection/binding outlines/handles. Search emphasis persists until selection changes. Renderer state selectors forward the required host fields; scrollbar gray and frame presentation are additional narrow visual differences. [CanvasGridSize.tsx](../../packages/excalidraw/components/Stats/CanvasGridSize.tsx) adds a grid-size editor beside upstream's **gridStep** editor.

`P: ExcalidrawView.ts`, common-host highlight capability, and EA selection/grid workflows drive these settings. Upstream has a grid and selection visuals, but the supplied controls do not make `CanvasGridSize` redundant: size and step are different state properties. A generic parameterized upstream grid control could replace that small copied component. Consolidate renderer knobs into upstream render configuration only when dark-mode and per-root ownership are preserved. **Gate:** V07, V09, V10.

**PR #520:** The static canvas keeps the host link opacity, grid colors and
directions, and frame colors. Binding previews stay in the interactive canvas
and no longer invalidate the static canvas. Stats uses the draft line's
version for live updates and retains the host grid-size row.

<a id="obs-028"></a>
## OBS-028 — Zoom, pen/touch gestures, and navigation

**PR #518** adopts the upstream zoom menu's open-across-selections behavior from Excalidraw #13054 and removes the incremental-action event override. A host-only close preserves Obsidian's existing fit and reset dismissal, which the fork's minimap test checks. The fork still supplies live host min/max values and wheel anchoring. See the [merge review](pr-518-merge-review.md).

**Plugin #3087 and #3086 (2026-12-03):** Canvas wheel zoom uses the coordinates of the delivered wheel event, including when Obsidian receives it without a fresh pointer move. Minimap zoom still uses the viewport center. The zoom menu keeps incremental actions open through the selection event, while fit, reset and the existing dismissal paths keep their behavior. The fix belongs where the runtime receives the wheel event and owns menu selection. Both changes can be proposed upstream, with no public API, serialized scene or host protocol changes. Owned tests exercise queued zoom, the center path, and consecutive steps. Artifact browser tests dispatch trusted pen and wheel input. macOS background-window delivery and physical stylus behavior remain outside those browser checks.

**Alt/Option+Arrow correction (2026-11-21):** The reported core-Obsidian move-line hotkeys reproduce the failure in both native windows. The plugin passes only eligible owning-canvas navigation through its root scope, preserving Markdown input and cleanup. Component navigation remains upstream-identical; this branch adds artifact baseline coverage only. See [before/after evidence](alt-arrow-navigation.md).

**PR #485 (2026-11-15):** Adopt upstream caret-anchored keyboard zoom while
preserving live host step/min/max. Null anchors still use the viewport center;
canvas offsets and changed settings are covered by seven owned action cases.
There is no mode/protocol/data change. See [the review](pr-485-merge-review.md).

**PR #483 (2026-11-13):** Centered minimap wheel zoom reuses upstream AppWheel/AppViewport while preserving live host limits and modifier behavior. The new zoom menu reads the same live limits, including values beyond upstream defaults. See [merge review](pr-483-merge-review.md).

Final combined macOS validation passed all feature scenarios, the JavaScript
error gate and cleanup. Earlier intermittent ResizeObserver failures below
remain historical evidence; this change does not fix that separate issue.

The 2026-10-26 plugin #3008 correction makes `App.wheel.ts` read `getZoomMin()`
before normalization, and `viewport.ts` read both live host limits when scroll
constraints are present. A locked viewport still retains its explicit zoom
floor. The plugin's `zoomMin`/`zoomMax` settings remain the source of truth;
there is no protocol or persisted-data change. Seven focused controller tests
cover 1% minimum, no 10% snap-back, defaults, live settings, locked/unlocked
constraints and a maximum above/below 3000%. Native macOS main/popout assertions
pass; the overall error gate retains known ResizeObserver teardown errors.

**Minimize, preserving input ordering.** Zoom step/min/max and fit ceiling come from host settings; the fork default step is smaller. `zoomToFitElements` already delegates to upstream `zoomToFitBounds` with a legacy margin conversion, ceiling, and no step snapping. Wheel handling uses composedPath and an optional reversed modifier policy. Touch changes include pen-mode single-finger panning, double-tap eraser, configurable pinch behavior, active-PDF gesture suppression, and disable-double-click-text **creation** without blocking editing existing text. Pen cursor behavior, view-mode double-click forwarding, context-menu suppression during movement, and keyboard handling are additional deltas.

`App` moves pan startup after cursor/pointer bookkeeping so the plugin can observe pointer-down events during panning; upstream's earlier pan check has different collaboration/pointer semantics. Right-button pan itself is already upstream. `P: host settings adapters` and `ExcalidrawView.ts` consume these differences. [laserTrails.ts](../../packages/excalidraw/laserTrails.ts) still discovers `window.ExcalidrawAutomate.LASERPOINTER`, which `P: ExcalidrawAutomate.ts` exposes as live laser settings. Move that internal read through the typed boundary while preserving the public EA getter; absence of a direct import is not proof of no consumer. **Gate:** V03, V09, V11; D09, F03.

The fork also retains `toggleLaserPointerTool` in the action-name/shortcut maps (`K`), but no registered action implementation or call site for that action name was found in either supplied repository. This is a bounded metadata-cleanup candidate, not evidence that the active laser tool or its settings are unused. See D03/D05.

<a id="obs-029"></a>
## OBS-029 — Selection, line editing, and geometry API adapters

PR #512 counts visible arrow labels as direct hits, including overlap with
filled shapes and geometry checks when saved text coordinates are stale.
Selection, editing and Alt-drag duplication use the upstream hit rules.
Host text callbacks and existing selection adapters retain their ownership.
See the [merge review](pr-512-merge-review.md).

PR #497 adopts upstream same-frame group retention and cross-frame ungrouping. The fork’s independent unlocked-hit selection rule stays in the pointer-down path. See [merge review](pr-497-merge-review.md).

**PR #486:** Adopt upstream fractional-index conflict prioritization unchanged.
Owned three-step undo/redo coverage preserves link/custom-data sentinels; exact
parent code fails the final order. AppWrap adopts selection-scoped tracking and
keeps existing containers/arrows on unbind. See the [review](pr-486-merge-review.md).

**PR #485 (2026-11-15):** Adopt upstream edited-text side handles, current-scene
lookup and Alt+W. Preserve the legacy two-argument helper, host metadata and
unlocked-hit behavior. The approved two-line cleanup releases drag listeners on
editor unmount and its subscription on pointer completion. Full/tray/compact
browser and native main/popout coverage, including actual root teardown with a
snap guide, is recorded in the [review](pr-485-merge-review.md).

**Preserve public adapters, favor upstream internals.** `App` exposes history undo/redo, selection and z-order wrappers, line editor entry, container resizing, arrow-binding refresh, and scene-point color sampling. Selection resolves groups and bound text; `setSelection` is an internal App helper. `refreshAllArrows` in `obsidianUtils` recalculates arrow binding geometry and cache/capture state; `updateContainerSize` delegates to exported element resize calculations. `forceFlushSync` optionally flushes AppState updates for host ordering. Additional input changes favor unlocked hits over locked ones, protect selection while the mobile context menu is open, and avoid a synthetic touchscreen line adjustment when no segment exists.

PR #501 carries `inside` elbow binding through upstream routing and shape
conversion. The existing public arrow refresh recalculates geometry from the
saved binding and leaves the inside fixed point in place. See the
[merge review](pr-501-merge-review.md).

`P: ExcalidrawAutomate.ts`, scene-data utilities, and `ExcalidrawView.ts` consume these methods; the latter calls `getColorAtScenePoint` and `forceFlushSync`. Extra root exports often expose upstream geometry functions directly. Reuse upstream actions/viewport/selection machinery rather than maintaining equivalent algorithms, but preserve capture/undo timing, group semantics, locked elements, and legacy public signatures. The private unused `ElementStore.add` parameter is a separate safe cleanup candidate, not a reason to delete these adapters. **Gate:** V02, V08, V09, V10; D03, D06.

**PR #458 ownership update (2026-10-06):** unlocked-hit precedence moves from `App.handleSelectionOnPointerDown` to [AppSelectionTool.handleSelectionOnPointerDown](../../packages/excalidraw/components/App.selectionTool.ts). Upstream still clears selection beneath a topmost locked overlap when no unlocked hit is selected; it does not replace this fork requirement. `App.setSelection` remains byte-for-byte intact, including group IDs, bound-text exclusion, and previous selection. The mobile context-menu pointer-move guard remains in App. Selection clearing, pointer-up handling, cropping, and resizing use the upstream extracted owner exactly once. The [new public-API tests](../../packages/excalidraw/tests/obsidianSelection.test.tsx) run without `window.h`; locked-overlap tests fail against the unmodified incoming selection tool and all four pass with the migrated override. Live main/popout behavior and validation limits are recorded in the [merge review](pr-458-merge-review.md).

**PR #462 ownership update (2026-10-11):** group-selection helpers now live in upstream [App.selection.ts](../../packages/excalidraw/components/App.selection.ts), and drag, box-selection, frame-membership and transform-handle dispatch follow upstream `AppSelectionTool`. The unlocked-hit override remains unchanged. Keep legacy synchronous `selectElements`/highlight/z-order behavior alongside the new upstream selection API; it is not an equivalent replacement for locked search results or host call ordering. Retained rotated-container imports and the owning-window pointer RAF are fingerprinted. Ten independent mounted-API tests cover both API families. See the [merge review](pr-462-merge-review.md) for consumer accounting and runtime/validation limits.

**PR #463 update (2026-10-11):** crop modifiers, side uncropping and transient drag offsets follow upstream verbatim. The existing unlocked-overlap override, owning-window pointer RAF, host callbacks and mobile flag remain. Upstream now exports `getNextSingleWidthAndHeightFromPointer`, so its fork-only export comment is removed; `App.updateContainerSize` retains the helper and rotation behavior. No host API or protocol changes. See the [merge review](pr-463-merge-review.md).

<a id="obs-030"></a>
## OBS-030 — Host Mermaid conversion and editable diagram metadata

[PR #519](pr-519-merge-review.md) The shared Dialog now implements the identical showCloseButton condition upstream. Retire the duplicate override while keeping the TTD caller and focus and close tests.

PR #508 enables the upstream web app's lazy chunk retries. The fork package
builds still use the Extras adapter and exclude the standalone Mermaid import.
See the [merge review](pr-508-merge-review.md).

**PR #482 (2026-11-05):** Converter 3.6.0 / Pele 1.13.0 remain Extras-provided
with the existing service contract 3.0.0. Clipboard and the active host dialog
adapter apply upstream elbow defaults; explicit caller configuration and
definition curves retain precedence. Adopt upstream source-line errors and
editable Gantt, timeline and quadrant charts. Keep host retry/cache, public
loaded/api, queued previews, image source and selection metadata; no retirement.
`obsidianMermaidConfig.ts` and Extras preserve the removed `flowchart.curve`
option for EA/public callers, using the pinned converter's existing Pele input
without rewriting source. Native and packed-consumer tests cover both option
generations; ordinary converter calls remain unchanged.
See [the merge review](pr-482-merge-review.md) for source, consumers and validation.

**TTD close control (2026-10-31):** Both dialog tabs opt into Dialog's existing
close button on desktop, retaining a single button on phones and the existing
close/focus-cleanup path. No new styles or dismissal handler. Owned source
cases cover both tabs/fallback and close/reopen/Escape; built browser cases
use trusted clicks and keyboard input at desktop/tablet/phone widths, and the
native real-Extras probe covers main/popout dismissal. See
[validation](ttd-close-button.md). Shared Dialog presentation is also OBS-024.

**Preview background (2026-10-31):** `TTDDialog/common.ts` uses the same
white/dark-filtered background as `exportScene`, rather than the host-overridable
`--default-bg-color`. This keeps the surrounding panel continuous with the
rendered image without changing Obsidian's theme variables. Fork-owned unit
tests cover both themes, export errors and reset; the maintained native dialog
probe compares real canvas corner pixels with computed panel colors under a
deliberate variable collision in main/popout windows. No host protocol, image
source, export API or saved-scene change. See [validation](mermaid-preview-background.md).

**PR #478:** Per-diagram loading belongs inside the Extras build, not the fork's
runtime. Keep public loaded/api, lazy host activation, retry/cache, queued latest
preview and persisted editable-image source. Upstream web-app service-worker
prefetch is outside Obsidian. Twelve diagram kinds now have offline Extras
browser/native assertions. No equivalent replacement justifies retirement.

**PR #475 (2026-10-27):** Upgrade the external engine to converter 3/Pele via Extras component 3.0.0; the plugin requires that exact version. Copy readonly image skeletons in the dialog and queued converter while retaining `customData.mermaidText`. Seven of twelve tested kinds still produce images, so selected-source metadata remains required. Host/public loaded/api, retry/cache, queue and pending preview remain; adopt upstream source-aware errors and owning-environment metrics. Forty-one Windows offline/main/popout/persistence assertions pass; no Obsidian 1.15 engine or additional retirement. See the [PR #475 review](pr-475-merge-review.md).

**PR #472:** Preserve host loading in the existing fork helper and adapt it to
upstream's retry/status API; failed API loads release the cache, and activation
failure yields to the plugin prompt. Clipboard host loading stays inside
upstream's text-fallback handler. `useTextGeneration.ts` now matches upstream:
its new dialog API argument is already host-provided, replacing the redundant
local host lookup. Pending-preview refresh, selected-image source, queue/public
aliases and image metadata remain. Five focused loader tests and real-Extras
offline main/popout preview/save-reopen checks pass; no bundled Mermaid or new
scene-file loader. See the [review](pr-472-merge-review.md).

**Retain the host boundary; upstream general rendering fixes.** [MermaidToExcalidrawLib.ts](../../packages/excalidraw/components/TTDDialog/MermaidToExcalidrawLib.ts) obtains the host's lazy Extras-backed library, caches only a ready instance, permits retry after enablement, queues conversions, and returns converted elements/files or an error. Generated image elements retain `customData.mermaidText`; the dialog seeds text from a selected Mermaid image. TTDDialog replaces the package dynamic import, guards late results after unmount, and closes when the host library is unavailable. Paste and generated-text validation use the shared host API. App accepts a Mermaid tool/render option and preserves selection where required.

`P: ExcalidrawRoot.ts`, Mermaid utilities, host adapter, EA conversion APIs, and the optional Extras integration consume these paths. `useMermaidRenderer` retains the latest content while another render is running and rerenders when the library becomes ready; these are plausible generic upstream fixes. Always-on preview is a separate keyboard/layout workaround, and the support-oriented example is branding, not a loader requirement. `loadMermaidLib` and `loadMermaidToExcalidrawLib` are both reached; consolidate their shared loading logic without dropping public `loadMermaid` or retry/queue behavior. **Gate:** V06, V07, V10; D13.

<a id="obs-031"></a>
## OBS-031 — Help, welcome screen, and library workflows

**Good host-composition candidates.** Help buttons/menu text and destinations point to plugin documentation, issues, and the Visual PKM channel. Welcome Heading accepts color/message, and menu layout is denser. The library browse control adds a localized tutorial; `LibraryMenuHeaderContent.onLibraryExport` replaces upstream `saveLibraryAsJSON` with a global-document data-URL anchor using a fixed Obsidian filename. The Mermaid starter example also promotes plugin support.

`P: ExcalidrawRoot.ts` composes custom welcome and menu content. Upstream already exposes `WelcomeScreen`, `MainMenu`, and related composition slots, making branding a realistic candidate to move into the plugin. Keep any public Heading props as compatibility shims until their consumers migrate. The library export replacement needs a platform test before upstream restoration; a file-download workaround is not justified or obsolete solely by its age. Existing upstream library URL/referrer flow remains in use. **Gate:** V06, V07; D14, D15.

<a id="obs-032"></a>
## OBS-032 — Theme notifications and host locale ownership

**Retain document isolation; reassess notification overrides.** [i18n.ts](../../packages/excalidraw/i18n.ts) lowers translation eligibility from 85 to 66 and stops changing the containing document's `lang`/`dir`, avoiding mutation of the whole Obsidian application. Fork locale additions label extended stroke/font/frame controls. `actionToggleViewMode` calls the host before changing state. `actionToggleTheme` continues its own update even after invoking `onThemeChange`, unlike upstream's early return. Upstream actionFrame now includes the complete appState; PR #465 retires its formerly explicit fork theme echo.

`P: src/view/components/ExcalidrawRoot.ts` actively passes `onThemeChange` to `ExcalidrawView.onThemeChange`, which updates saved scene theme, asynchronously reloads themed files, updates the tools panel and schedules dynamic styling. The callback is not unused. Restoring upstream's callback early return requires an explicit plugin-controlled theme update and ordering tests; preserve both notification and component-state behavior until that migration is proven. Also ensure a frame action cannot reset the theme before removing its theme echo. Translation threshold is a product preference that could become host configuration. Do not restore whole-document lang/dir mutation while embedded in Obsidian. **Gate:** V03, V07, V08; D11.

**PR #465 partial retirement:** actionFrame's theme echo is replaced by upstream's full appState spread, verified through dark-theme frame wrap/unwrap. Theme callbacks and other host notification contracts remain. See the [review](pr-465-merge-review.md).

<a id="obs-033"></a>
## OBS-033 — Fork regression tests and fixture adaptations

The root test workspace declares its direct pako, pako type, and workspace
math dependencies. A frozen pnpm install can resolve the independent wasm
and ellipse tests without relying on packages installed by the editor or
the consuming plugin. These dependencies are development-only. See
[plugin PR #3126](https://github.com/zsviczian/obsidian-excalidraw-plugin/pull/3126).

**PR #491:** Eight independent mounted-editor/reconciliation cases protect raw
Markdown versus parsed labels, window-blur continuation, actual document-focus
submission, external updates, local drafts, deletion and unmount. The new actual
artifact case runs in both production and development with trusted text input
and canvas hit checks. Headless blur events cover handlers, not OS focus; native
Obsidian and remaining platform evidence are listed separately in the
[review](pr-491-merge-review.md). Preserve the upstream frame tests verbatim and
the broader four-case owned marker/group regression.

**PR #486:** Extend owned wrap tests for retained-container links, newly added
links, interior/group/locked/marker discovery and history collisions. Add trusted
W/undo/redo browser input in full/tray/compact for both actual artifacts. Pending
and completed execution are distinguished in the [review](pr-486-merge-review.md).

**PR #485 (2026-11-15):** Eight owned source cases protect caret/center anchors,
live host zoom policy and the exported text helper's legacy call. The actual
artifact driver protects glyph masks, fractional widths/paste, full/tray/compact,
Alt+W, drag identity and unmount cleanup. Packed declarations protect the old
helper signature. Complete matching-build acceptance and six focused native text
cases pass; historical bootstrap/lint limits and the recovered outer deadline
remain explicit in the [review](pr-485-merge-review.md).

**PR #483 (2026-11-13):** Owned minimapIntegration tests and built-browser minimap driver protect full/compact/tray, opt-outs, live limits, actual pixels/navigation, export omission and scene-destroy cleanup. Native minimap/Zen/device coverage is registered by the plugin coordinator. Execution and remaining native failures are recorded in the [review](pr-483-merge-review.md).

**PR #478:** Seven fork-owned real-scene placement cases protect incoming
flowchart centering, obstacle gaps, rounding, bindings and inherited host styles. Upstream implementation
and tests remain verbatim. First-use diagram modules are exercised in Extras'
actual built browser bundle and the plugin's native gateway.

**PR #477 follow-up (2026-10-30):** The built-browser grouping/history fixture
must not pointer-click an already active Selection button: that deliberately
activates Lasso (`components/Tools.tsx`). Passive failure evidence confirms this
caused the selection readiness timeout. Check the active tool before the setup
click; preserve every selection/group/delete/undo assertion. All 18 normal
production/development browser cases pass after this test-only correction.
No upstream-owned test or production source changes.

**PR #477 / plugin #3022 follow-up (2026-10-28):** The independent suite adds
nine immutable pairwise saved-image cases. Shared file identity, distinct crop
and display geometry, zero opacity, locked state, frame/group membership, links
and unknown host data must survive JSON restore without mutating the input.
These tests live entirely under `tests/obsidian/` and add no upstream-owned
runtime or test delta. Actual decoded raster/SVG/PDF output, source edits and
missing-file recovery belong to the plugin's repository-local native matrix;
their implementation is not a claim that native verification has passed.

**PR #475 (2026-10-27):** Add a frozen-image skeleton regression and `tests/obsidianPele.test.tsx`, mounting a real App through public API/context rather than legacy window.h. Host label metrics/rawText/alignment and the transient arrow-refresh option are checked. Seventy-three focused tests and the CPU canvas test pass; full suite remains red. Exact-parent transform snapshots reproduce the eight mismatches; no generated snapshots are accepted. See the [PR #475 review](pr-475-merge-review.md).

**PR #469 (2026-10-20):** Restore upstream hook declarations/initialization/mount in isTestEnv only, enabling the incoming ownership tests while retaining production/dev isolation. The final focused set passes 88 tests. The full older UI harness still fails; representative failures reproduce on the parent with the same test-only hook restoration. No broad suite pass is claimed. [Merge review](pr-469-merge-review.md).

**Retain and verify the test lane.** Added tests cover both host registries, raw-text lifecycle, marker role/undo, and body-portal visibility/theme. Existing tests gain owner-window animation, drag/tooltip/image readiness, clipboard file/raw-text, palette, and WYSIWYG assertions; font-count and accessibility selectors change with their UI contracts. Text fixtures and helpers include rawText. The [validation matrix](validation.md) maps exact files to intended assertions and missing end-to-end evidence.

`App` also comments out upstream `window.h`/test-hook initialization. Standard component tests access that test hook; until test setup is verified/restored with an Obsidian-runtime-safe guard, tests' presence is not evidence of an executable passing suite. Restore upstream test-only behavior where possible without polluting production or another editor's runtime. No component tests or builds were run in this audit because dependencies/Obsidian were not provisioned. Only the new inventory checker tests and static/document validations are claimed. **Gate:** V02 and all affected focused lanes; F04.

The PR #458 checkpoint adds four mounted-editor selection regressions using `onExcalidrawAPI` and ordinary DOM events, without the disabled hooks. These pass in the standard Vitest configuration. The existing selection/crop/duplicate suites still fail during collection because `createTestHook` is not exported; this passing new lane does not close F04 or imply the older suites passed.

PR #465 adds [obsidianWrap.test.tsx](../../packages/excalidraw/tests/obsidianWrap.test.tsx), with five standard-lane tests for explicit-link/raw-source/history ownership, original-container restoration, dark frame theme, edge-aligned stroke clipping and marker guards. It does not use disabled window.h hooks. The new incoming wrap suite shares the existing collection/type limitations; desktop owning-window probes supply separate runtime evidence. See the [review](pr-465-merge-review.md).

<a id="obs-034"></a>
PR #477 adds independent owned/inherited configurations and standard source/browser/package reports under [tests/obsidian](../../tests/obsidian/README.md). Fingerprint-checked test-only render/tool-clock adapters preserve actual editor bootstrap and scheduling; trusted built/native input remains separate evidence. Source coverage excludes generated/vendor/type-only files, lists unexecuted modules by OBS group, and ratchets the actual host/portal/event-bus boundaries. Four narrow existing test-type errors are repaired; dedicated owned types include real host return signatures. The clean packed bundler consumer protects emitted declaration export paths (OBS-002/004). No fork runtime algorithm, protocol, version or persisted scene change. Inherited/root-update failures and restored golden changes remain explicit diagnostics; no blanket timeout or auto-accepted snapshot remedy. CI runs on ordinary hosted PR runners; native host ownership stays in the plugin coordinator.

## OBS-034 — Repository export and local workflow artifacts

**Cleanup candidates, not product behavior.** Root scripts add `repo:export` and a machine-specific `repo:update` rsync from `~/Downloads/update/`. [generate-repository-zip.sh](../../scripts/generate-repository-zip.sh) creates a filtered, text-focused archive excluding images/fonts/binaries and many directories. `.gitignore`, package `.gitignore`, and `.nvmrc` support local export/deploy/Node setup. The fork also contains a non-UTF-8 `dirtree-mine.txt` tree dump and an empty `packages/excalidraw/npm` file.

No runtime consumer of the tree dump or empty file was identified; both can be considered for a separate housekeeping removal. Export tooling may be useful but its output is **not a complete source snapshot** and must not become the sole inventory baseline. Missing example-build script targets in the package manifest need confirmation/removal or restoration, not invocation under the assumption they exist. Keep local convenience commands isolated from publishing. **Gate:** source/reference scan and V01 for changes to manifest scripts; D04, D16.

<a id="obs-035"></a>
## OBS-035 — Upstream-only examples and documentation lockfile

**Verified fork-tree removals; restoration purpose still needs review.** The fork lacks the complete `examples/with-nextjs/` and `examples/with-script-in-browser/` trees present at the verified upstream merge base, and lacks `dev-docs/yarn.lock`. The ledger includes all 39 paths, including example binaries. Commit `a385293bf` removed example configuration to fix `yarn.lock`; commit `1d8b33260` removed the documentation lockfile. These are repository-maintenance differences, not 39 required Obsidian features.

Review the surrounding workspace and dependency history before restoring examples or the docs lockfile. Prefer retaining upstream examples/docs when they do not violate a host constraint, especially to test the preserved ESM package contract, but do not reinstate a lockfile from another dependency graph or obsolete tooling merely to shrink the diff. **Gate:** repository/dependency review and relevant example/ESM validation; D17.

<a id="obs-036"></a>
## OBS-036 — Comment-only, formatting-only, and inert differences

[PR #519](pr-519-merge-review.md) Retire the inert iOS 18 TODO about upstream #9027 and missing final newline in data/filesystem.ts. It now matches upstream including cancellable saves. Fonts and EyeDropper remain separate candidates.

**Highest-confidence decustomization targets.** Four complete file differences have no functional code delta: `element/bounds.ts` adds a fingerprint to an identical return; `fonts/fonts.css` adds four comments to unchanged source values; `data/filesystem.ts` adds a TODO and changes the final newline; `components/EyeDropper.tsx` only reformats a cursor object. Restoring these files from the supplied upstream can remove four changed paths without removing a host feature. Relocate a still-useful historical note into the relevant catalog entry rather than keeping a code conflict alive for it.

PR #465 restores bounds.ts byte-for-byte to incoming upstream, retiring its inert return-expression comment. The other three comment/format-only paths remain candidates for separate review; no whole OBS-036 retirement is implied.

PR #518 removed the inert WeakMap enumeration loop (OBS-019), returning `shape.ts` to upstream. The private `ElementStore.add(originalId?)` parameter is unused (OBS-029). Definition-only exports `PRECEDING_ELEMENT_KEY` and `isLaserPointerActive` need broader public/type-surface checking before removal even though no call sites were found in the supplied repositories. A no-op proof is stronger than “old comment” or “no direct plugin import”; keep that distinction in review. **Gate:** byte/source diff, reference/type scan as applicable, and narrow validation; D01–D05.

<a id="obs-037"></a>
## OBS-037 — Anchored images and embed-aware resizing

**PR #475 (2026-10-27):** The auto-merge only forwards host metrics into bound-element updates; anchored size/embed-scale guards remain unchanged. The new binding implementation is upstream-owned. Windows image/export main/popout checks pass; signed/multi-resize and physical mobile remain separate gates. See the [PR #475 review](pr-475-merge-review.md).

**Retain persisted geometry semantics.** [resizeElements.ts](../../packages/element/src/resizeElements.ts) prevents ordinary single-element resizing of `customData.isAnchored` images and preserves anchored dimensions during multi-element transforms, while positions can still change. For iframe/embeddable elements, Shift/aspect-ratio resizing adjusts content magnification through the saved scale tuple instead of treating it like a flipped bitmap. The helper exported for `App.updateContainerSize` preserves upstream dimension calculations around these exceptions.

`P: src/utils/excalidrawViewUtils.ts` sets anchoring; `src/utils/utils.ts` reconciles source asset scaling; `ExcalidrawAutomate.ts` creates anchored images. These are active consumers and saved-data behavior, not redundant generic locked-element handling. Upstream locking and aspect-ratio preservation are not the same as “move the anchored item but keep its intrinsic dimensions” or “resize the embed's content scale.” A plugin-side implementation would need an appropriate pre-transform hook and matching undo behavior. **Gate:** V08, V10; test single/multi selection, signed scale, and embedded content sharpness.

PR #458 moves the unchanged resize/crop dispatch from App into `AppSelectionTool`; the customized `resizeElements.ts` remains its transform implementation. Native main/popout probes confirm an anchored image keeps its dimensions, Shift-resizing an embed changes its magnification, and a decoded PNG crops through the extracted handle path. This does not replace multi-selection, signed-scale, export, or physical-device coverage.

PR #462 follows the additional upstream crop/drag/transform-handle extraction without changing saved anchoring or embed-scale behavior. The retained host container-resize API still uses its rotation and resized-coordinate helpers. Validation and platform limits are recorded in the [merge review](pr-462-merge-review.md).

PR #463 retains both anchored single/multi resize guards and embed magnification. Only the now-upstream dimension-helper export loses its redundant fork comment. New crop options do not change saved image/PDF metadata or embed scale; main/popout integration evidence and signed/multi-selection limits are recorded in the [merge review](pr-463-merge-review.md).

<a id="obs-038"></a>
## OBS-038 - Scoped native Lucide insertion action

**Plugin PR #3019 (2026-10-27): retain the narrow host entry.** The shared
[ImageMenu](../../packages/excalidraw/components/ImageMenu.tsx) adds a localized
Lucide action for its existing desktop/tray/mobile consumers. It forwards
`app.id` through [runAction](../../packages/excalidraw/obsidianUtils.ts) and the
protocol-3 [host contract](../../packages/excalidraw/obsidianExcalidrawHost.ts).
The existing host registry (OBS-006) retains its lifecycle; menu composition
(OBS-023) remains shared. No active view, Obsidian icon catalog, converter,
picker state, special renderer or resize behavior enters the component.

`P: src/core/main.ts`, `src/core/managers/obsidianExcalidrawHostAdapter.ts` and
`src/view/sidepanel/LucideIconPicker.ts` resolve the initiating editor exactly.
The plugin owns native conversion, EA/CLI insertion, target guards and saving.
Upstream's image action does not provide this installed Obsidian icon workflow.
Move the entry into plugin composition only if all shared image-menu consumers
can expose an equivalent localized command with the initiating editor identity.
Never replace this boundary with global plugin discovery or active-view fallback.

Seven current host tests and the artifact/declaration build pass. Windows
Obsidian 1.14.5 verifies actual menu dispatch, fresh-popout insertion, history,
stale-target refusal and cleanup; exact local artifact evidence is recorded in
`P: docs/LUCIDE_ICON_VALIDATION.md` (report excalidraw-obsidian-uvQpEQ).
This is an unpublished paired protocol change. Publish/install matching exact
package bytes before release; restored-popout/cold-start, physical mobile,
macOS/Linux and hosted CodeScanner gates remain. **Gate:** V01, V03, V08, V10.

<a id="obs-039"></a>
## OBS-039 — SVG conversion entry points

**Plugin #3027 (2026-10-31): retain the narrow insertion boundary.** Four
production files participate: the fork-owned `ImageMenu.tsx` adds
`runAction("importSVG", app.id)`; the fork-owned host contract/utility add
protocol-4 `prepareMermaidSVGInsert(editorId, diagram)`; the upstream-owned
`TTDDialog/common.ts` has a fingerprinted pre-insertion block. SVG Mermaid
output closes TTD before the host prompt, preserving its source in existing
dialog storage. The host returns staged native elements, the unchanged image,
or null to cancel. Native diagrams, ordinary SVGs and standalone insertion
retain their synchronous path. A retired editor cannot accept a late result;
unexpected preparation errors remain logged and do not insert.

`P: src/shared/svgConversionActions.ts` owns prompting, inert conversion,
exact editor/file/document guards and the file picker. Scene right-click
conversion, layer placement, shared SVG bytes, undo and save/reopen are entirely
plugin-owned. No converter, Obsidian object graph, active-view state, source
fetching, new renderer or resize behavior enters the fork. Extras service/API
and release/dependency versions are unchanged. Protocol 3 is rejected by the
paired plugin/runtime; publish/install matching package bytes before release.

Upstream's TTD insertion has no awaitable host conversion decision. Post-change
scene observation would also affect loaded diagrams and split undo into two
operations; DOM interception would couple behavior to dialog internals. Retire
this hook only when upstream supplies an equivalent scoped pre-insertion
extension. Existing OBS-006/023/030 behavior is retained, not duplicated.
Validation and platform limits are recorded in `svg-conversion-entry-points.md`.
**Gate:** V01, V03, V04, V07, V08, V10.

<a id="obs-040"></a>
## OBS-040 — LaTeX image stroke ink

**Retain the existing stroke action with an element-aware target.** In an
Obsidian host, an image with string `customData.latex` supports the regular
stroke palette. `obsidianUtils.ts` owns eligibility. `shapeActionPredicates.ts`,
`colorTargets.ts` and `actionProperties.tsx` consume it when displaying,
resolving and applying the existing action. Standard images and standalone
Excalidraw use the upstream eligibility rule. This uses the existing host
presence check and element properties, with no adapter or schema change.

`P: src/shared/LaTeX.ts` and the plugin's embedded-file loader own actual
MathJax SVG generation and rendering. The plugin applies the saved stroke as
inherited SVG ink and keeps explicit TeX colors. The component has no
knowledge of the renderer or the drawing registry. Retire this delta if
upstream supports an element-scoped image stroke color capability the plugin
can opt into without affecting ordinary images.

The owned `latexStroke.test.ts` exercises host and standalone eligibility and
the actual stroke action. The paired plugin native suite checks image pixels,
selection, undo/redo and physical persistence. **Gate:** V01, V03, V04, V08, V10.

## Runtime compaction checkpoint (OBS-003, OBS-013, OBS-032, OBS-033)

Production packaging compresses exact font-subsetting binaries and shares locale paths while retaining JSON module namespaces. The plugin reuses existing font metadata and narrows its private Chroma entry. Source/namespace/binary/browser/native assertions preserve the existing contracts. See [scope, measurements and acceptance](runtime-compaction.md).

## Color picker ownership checkpoint — OBS-021/025/033

Plugin #3061: preserve existing nested popup focus using the mounted content owning document before Radix default autofocus. Exact main/pass and popout/fail native reproduction plus actual production/development artifact regression. No new listeners or protocol. [Investigation and acceptance](color-shortcuts-3061.md).

## Glyph comparison CI follow-up — OBS-019/033

Plugin PR #3064 CI exposed one synthetic text fringe pixel changing from 204 to 192 with both dark glyph silhouettes unchanged. The browser test now uses the same strict dark-core comparator as seven executable controls, including four one-pixel translations and removal of one core pixel. Threshold 200 remains diagnostic. The exact CI sample is a test-only fixture; production text placement is unchanged. [Details](glyph-pixel-ci.md).

## Fractional paste fixture in Linux CI — OBS-019/033

Plugin PR #3064 run 44891234165 passed the corrected glyph comparison, then exposed a platform-dependent paste fixture: Linux measured a legitimate natural text width of 195px. The test now pastes a glyph at 400px so its width exceeds the 200.46px container limit, and requires exactly that fractional limit. This strengthens the precision assertion without assuming system-font metrics. All 38 production/development browser cases and focused lint/format pass; the hosted rerun remains pending. Production text code, artifacts, versions and public/serialized contracts are unchanged. Existing Windows native keyboard evidence remains applicable; this test-only correction does not require a new device workflow.

## PR #503 editor regions and pnpm (OBS-002/003/004/007/008/020/021/022/024/033/035)

[PR #503](pr-503-merge-review.md) moves full and compact layout ownership into upstream regions and gives the host action rail a scoped style inside the region. Tray and mobile maintain their host controls, image menu, actionable toast and stats. New region observers use the editor's owning window. The package keeps the two build outputs, the private React and lazy Mermaid boundaries, and the published type-only element history paths. The current lockfile is [pnpm-lock.yaml](../../pnpm-lock.yaml). The reviewed retirements remove the obsolete desktop LayerUI selector overrides, the upstream-deleted Node sample, replaced base TypeScript paths and legacy lockfiles.
