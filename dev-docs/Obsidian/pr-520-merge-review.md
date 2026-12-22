# PR #520 upstream merge review

The fork parent is `1648a5ba6cf624c01cafb4b8283090aec9c9d2c3`, the merge base is
`9743fa54f920249a594305c9306e8204b6dbeaf7`, and the incoming head is
`c2afe49b0c37eef1983e65fc6a4a15d873a1fd0c`. Both repositories are on `master`.
The plugin source is `7c01bb52191e39651db34dbb170dd01a3f8c8b33` with pre-existing
local edits to `AGENTS.md` and `debug.log`. Its exact component pin is 0.18.155.

## Both-parent comparison

- **StaticCanvas and types (OBS-027).** The sole conflict was the removal of
  `suggestedBinding` next to four host fields. The static renderer still uses
  link opacity, grid colors and direction, and frame colors supplied by the
  view and theme settings. Keep those fields in the selector and render-state
  type. The binding preview keeps its interactive-canvas input and renderer.
- **App, linear element editor and Stats.** Adopt upstream's draft-line render
  invalidation and scene mutation notifications on existing elements. Keep
  host layout routing, the toolbar drag preview, the highlighter layer and
  owner-window input. Framed drafts already include their own version in the
  renderer's cache key. Stats keeps the separate host grid-size row beside
  grid step. The incoming drag, multipoint, selection and history fixtures
  account for the new render and element version timing.
- **AnimatedTrail, LassoPath, lasso and laser pointer (OBS-020).** The lasso
  now draws a dashed centerline in the editor's owning document. Local selection
  and collaborator playback share the new path implementation. Both still
  enter the inherited `startPath` offset correction for transformed panes.
  The laser retains its independent fill and fade behavior. Local lasso
  continues to use the selection color. The plugin does not call either
  trail class directly. Persistent selection and drawing formats are unchanged.
- The 16 incoming paths without a pre-existing fork difference match upstream,
  including the new lasso and linear-element tests, updated snapshots, and
  remote selection coverage. The inventory includes all five carried source
  differences, the browser regression, and the CI baseline pin. No fork
  customization was retired.

## Validation

The pre-merge production artifact SHA-256 is
`ddfe1b3ac688744c5e75aa183b3a95aee457e881bc23e78c96ce284067cfc48d`.
All 48 browser cases passed against the pre-merge artifacts, including lasso
and laser alignment in a translated pane and cleanup on release in both
builds. All 48 browser cases also passed on the candidate. The tests cover
Full, Compact, Phone and Tray editor layouts in Chromium, including popouts.

- Both candidate package builds, generated declarations, both type checks,
  the packed consumer, 286 fork-owned cases and coverage floors, and 15
  inventory checker cases passed. The candidate artifact SHA-256 is
  `3abebfda59d378909847aa121647cc68c8f439bd3ac3eb1e41f3c5a322f79229`.
- With the existing fork compatibility adapter, all 13 linear rendering
  cases and all 18 lasso cases passed. Three legacy collaboration assertions
  failed identically on the fork parent and candidate. The new collaborator
  path comparison passed. The raw upstream test command also reports older
  harness and snapshot differences. No snapshots were regenerated.
- Plugin production and development builds and all five bundle checks
  passed. The frozen production `main.js` is 5,174,732 bytes with 68,148
  bytes of headroom under 5 MiB. Its SHA-256 is
  `7785a6737f01d782834844947850c039ae3194af8bb6c36e76f223f8ee38aa56`.
  Focused lint found no errors. Existing App and Stats warnings are outside
  the merge's changed lines.
- The native core command stopped during an unrelated K-Plex producer build
  with TS7030 in `GraphIndex.ts`. The focused main/popout command excluded
  that producer and froze a fresh plugin build. The dedicated test vault's
  window went blank and the CLI timed out before installing the candidate.
  The vault still had the previous plugin artifact (SHA-256
  `f841c96151a419ad9b75e0ee1f5b423fe67de72e6085a916e55e095fe5aac93`).
  The dedicated automated native run did not complete.

The rebuilt plugin matched the production SHA-256 above and was deployed to
Zsolt's Brain. The copied hashes matched, the replacement instance became
ready, and the open editor reinitialized. The maintainer confirmed the
requested manual checks passed in Obsidian: elbow-arrow preview and binding
inside a frame, and lasso alignment, selection and cleanup in a popout. The
maintainer then authorized completing the merge. Physical touch and cold
startup were outside this manual check.
