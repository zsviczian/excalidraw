# PR #519 upstream merge review

Fork parent `b860c5464d766b411e4734d93b0ca652e76c991f`, base
`0d0121807d4ba7ec50b87f70f2cfcb9dc8817a91`, upstream
`9743fa54f920249a594305c9306e8204b6dbeaf7`. The plugin is
`acb97c7ede15535c7e63bec5d03c7ed740e98a85` with pre-existing local changes on
`quality/editor-performance-and-layout`. The installed and declared component
version remains 0.18.154. Only local test artifacts were exchanged.

## Comparison

Reviewed the 52 incoming paths, including 21 with prior fork differences.
Comparing added and removed lines relative to both upstream revisions
preserves the prior fork patch in 17 of those paths. The four changed
differences are Dialog, Modal styles, filesystem and scene export.

- **OBS-007, 009, 015, 018.** The plugin's ViewExportManager, automatic exports
  and ExcalidrawAutomate reach getPNG in src/utils/utils.ts. Area and padded
  frame exports already request PNG through exportScene. For ordinary exports
  obsidianExport.ts previously called exportToCanvas and then toBlob. Its flat
  PNG adapter now delegates encoding and editable metadata to exportScene too.
  Supply truncated numeric viewport dimensions and independent drawing scale
  before choosing tiles. Keep the existing configureCanvas hook for direct
  callers, maxWidthOrHeight precedence, frame colors, raw label text and SVG
  font permissions. Move marker filtering into shared restoreExportElements
  before bounds, including previews. Preserve original IDs in editable PNGs.
  Direct canvas, JPEG, screenshot and CLI input limits remain separate.
- **OBS-014, 016, 018, 020, 027.** Keep the host iOS, inversion, PDF and
  image policies around upstream's tile-aware temporary canvases and image
  reuse. Layer preparation keeps highlighter transparency, grid, links, frame
  colors, embed order and owner-document styles. Tile caches are per export.
- **OBS-008, 022, 024, 030.** Adopt upstream export actions, file-type state
  (browser only), background-job provider, modal keyboard handling and spring
  animation. Preserve the four host layouts, 1? default, absolute backdrop
  and dynamic style. Place the reduced-motion rule after declarations to avoid
  Sass mixed-declaration warnings. Upstream now implements the identical
  showCloseButton prop and phone-or-opt-in test. Keep the TTD caller.
  The new format tests exposed missing accessible names in RadioGroup. Keep
  upstream aria-label and omit the extra title in Obsidian to avoid the
  duplicate tooltip identified by eb2fd5dd1. This also applies to the theme,
  input device and box selection controls.
- **OBS-011, 036.** Preserve the missing tab-drag item guard in blob.ts.
  The only filesystem delta was an iOS TODO and final newline. The file now
  matches upstream, including stoppable saves. Vault writes remain host-owned.
- **OBS-002 through 007, 023, 026, 033.** Keep the workspace alias, development
  cross-env, host exports, action names, types, labels, icons and changelog.
  Both manifests and the lock follow the direct crc-32 dependency and drop
  png-chunks-encode and sliced. The evaluated artifact has no worker URL and
  uses the bundled local encoder. No new runtime files or protocol change.

## Validation

- Node 22.22.3 and pnpm 11.28.12. Frozen install, ESM, Obsidian,
  generated declarations, both type checks and the packed consumer passed.
  All 285 fork-owned cases and 46 offline browser cases passed, including
  Full, Compact, Phone, Tray, popup and TTD close behavior. The final unit
  fixture uses the control renderer because the editor harness requires
  a mounted drawing canvas. The 15 inventory checker tests passed.
- The previous production artifact requested an 8220.8-pixel canvas in the
  new flat PNG probe. Both new builds produced an 8220 x 260 PNG with no
  canvas wider than 4096. Decoding verified both sides of tile and band
  boundaries, transparent overflow and reloaded scene identity. A separate
  41020 x 260 probe passed on both builds with the same allocation bound.
  The latter is a width stress check. Mobile memory remains unmeasured.
- Focused Vitest diagnostics on the active checkout passed 113 of 115 cases,
  including all 20 tiled PNG tests and the two format selections that failed
  before restoring radio names. The remaining two SVG snapshot mismatches
  match UPSTREAM-152 and UPSTREAM-153 in test-deviations-3022.json. No
  snapshots were refreshed. An earlier unscoped run also discovered archived
  worktrees. Prettier passed. The default ESLint command encountered the existing
  duplicate @typescript-eslint resolution problem. Resolving plugins relative
  to eslint-config-react-app passed on the seven focused files with two
  import-order warnings on the existing editorLayout imports.
- Plugin production and development builds and five bundle checks passed.
  Production main.js is 5,170,921 bytes with 71,959 bytes remaining under
  5 MiB. Existing circular dependency, Browserslist and development source
  map warnings remain. SHA-256 identities follow.

| Build | Component production JS | Plugin main.js |
| --- | --- | --- |
| Before | `76867893d9dd0dedb65727e1f18e4ddee54f6fa2b4fd3cdbc1be9205c9c2d689` | `6c9ca2f04621d86596c3b80041771a677380e2c43b67990b833582c581ca8b95` |
| Candidate | `73d3b4c2410569d562839cfe41e6f4181e97f997a15685bec981c688490176fc` | `ed136e7939c74322261f1282e9338bb51116ce0570c5225cd9f7bfb0bdcdc5f6` |

Windows Obsidian 1.16.1 in the repository-owned excalidraw-auto-test vault.
Run `npm run verify:obsidian -- --behavior-matrix --behavior-context=main,popout --behavior-cases=export-01,export-02,export-frame-padding-policy`.
The first baseline preparation reported a first-open prerequisite. After CLI
readiness, all six baseline export, saved-scene and reopen cases passed.
Cleanup and baseline restoration passed. The baseline runner reported failure
because main-window idle exceeded its deadline, with no window errors.
The first candidate run timed out during CLI preparation before installation.
The test window was blank and read-only path and eval probes timed out.

Physical iOS and Android memory limits, macOS, cold startup and restored
popouts remain separate checks. Test a large drawing with a dark-mode PDF
and a frame crossing a tile boundary, then reopen its embedded PNG.
