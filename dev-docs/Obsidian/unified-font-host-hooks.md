# Unified font management host hooks

This branch extends PR #502 (`9496e061313d8652af9cc16596b099495e705788`).
Vault I/O, network policy, font identities, favorites and the expanded Google
catalog are implemented by the plugin. The component retains provider-qualified
identities and its existing quick-access controls and customization.

- `canPreloadPreview` controls admission to the visible-row font observer.
  Selection still uses upstream font resolution. The default admits previews.
- `FontProvider.isUnavailable` lets the picker mark unresolved scene fonts
  with **Using fallback** while preserving the original family selection.
  The optional `fontPickerFooter` callback receives that selected family so the
  host can offer offline storage or direct users to download preferences.
  A registered face can still render from the current session.
- The Obsidian font picker prefers vertical placement in narrow panes.
  Its body portal keeps collision handling and focus in the owning window.
- Full and Tray Mode both mount the same Quick search control. The picker
  tests exercise opening it and filtering fonts in both desktop layouts.
- The main component exports its already bundled lazy WOFF2 decoder and
  unchanged, curated Google metadata. The plugin adds no second font codec.
- `Fonts.invalidateCustomFont` drops a cached custom registration and returns
  its faces for removal from the host's documents. The editor can resolve the
  family again when additional synchronized subsets arrive.
- `managesFontAsset` lets the host prevent browser loading of remote CJK
  CSS sources. Relevant subsets use host bytes, including in SVG export.
  Missing managed faces emit no remote SVG URL. Plugin startup supplies
  local bytes to the same face cache that the renderer uses on demand.
  The plugin releases those faces on teardown. The Windows Obsidian
  runtime-compaction check compares the offline glyph raster against the
  original Xiaolai subset in the main window and a popout. It also checks
  that loading a scene adds no duplicate face or vault read and that the
  SVG contains the local subset.
- `canInlineFont` controls external SVG font declarations. The internal
  preview configuration can request the existing local inlining behavior.
  Geometry and original scene identifiers use the ordinary export pipeline.
  All supported CSS font formats retain their Unicode ranges.

These are optional interfaces. The host protocol version and normal standalone
defaults are retained. The plugin still requires a coordinated package release
before it can depend on the added component exports.

The paired Windows Obsidian checks exercised the main window and a 388 px
popout, including legacy-font migration, fallback and offline recovery,
local Markdown previews, and external SVG embedding preferences. The earlier
runtime-compaction run also exercised stored Xiaolai subsets offline. The
final fork test fixtures use the mounted editor API to verify the default
pin hint, host footer, and selected unavailable family.
