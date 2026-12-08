# PR #511 context menus and pie slices

Fork parent `a32df325e1cfab1f1cc46dcbea72a4d38568e6bf`, incoming parent
`f50332d53b64180fa3907308a477120cf9559632`, and merge base
`b368c3bb37b29b7dcd583c6daf4e186eb3cb6053`. The review includes the six conflicts
and the behavior touched by automatic merges.

| Area | Resolution |
| --- | --- |
| Context menu and owner window (OBS-021/022/023/024) | Use upstream's Radix menu, action predicates, keyboard navigation and Arrange submenu. Preserve the plugin's `onContextMenu(elements, appState, onClose)` return value and the order of its entries. Keep Tab access to the existing host buttons. The fork's owner-document portal still constrains placement and handles dismissal. Submenus measure their owning window. The tray placement class applies to the canvas main menu, so the shared dropdown can render outside LayerUI. |
| Pointer and keyboard policy (OBS-023/029) | `AppContextMenu` owns suppression, touch-resize handling and owner-window timer cancellation. Right-click and pan release both honor the drawing preference. The `M` shortcut opens at the latest pointer without a synthetic mouse event. Upstream long-press selection preservation flows through the normal selection tool. |
| Ellipses, text and scene types (OBS-004/009/010) | Use upstream ellipse arcs, outside labels, stats, binding geometry, conversion and scene restoration. Accept whole ellipses without an arc so existing SVG and scripting consumers can still construct them. Regular ellipse and diamond labels retain `legacyTextWrap`. Converted wedges use the outside label dimensions. The text actions still preserve raw Markdown and bound link ownership. |
| Rendering and transforms (OBS-015/017/027/037) | Keep the fork's separate highlighter canvas next to the extracted menu render. Adopt upstream wedge rendering and routing elbow arrows after their bound elements. The existing anchored-image, embed scale, marker-frame and custom pen paths remain in their current owners. Sloppy's incoming draw pipeline keeps the existing fill selectors. |
| Regions, chart paste and actions (OBS-022/023/030/033) | Keep owner-window measurement and the host grid-size row while adopting lazy gaps and wedge stats. Adopt quoted CSV parsing and keep the Markdown paste path. Keep custom action registrations and fixture fields with upstream command, locale and shortcut updates. |

The old ContextMenu.scss fork delta retires. Built-in buttons use the same
upstream dropdown styling as other menus. The host styling file retains the
styles needed for the plugin's existing plain-button JSX. The JSX callback and
owner-document portal still serve the current plugin and have no upstream
equivalent. The package version remains 0.18.152.

## Verification

- The unmerged fork passed all four native baseline cases in Windows Obsidian
  1.16.0. They exercised canvas and element entries, Tab, marker toggling,
  frame-thumbnail set and clear, z-order, Escape and click outside in Full and
  Tray, in the main window and a popout.
- The candidate passed the same four configurations with the real Arrange
  submenu and saved pie-slice geometry. Eight existing native issue cases and
  the six-variant minimap case also passed. JavaScript and source-identity
  checks, cleanup and baseline restoration passed. The production plugin
  bundle was 5,120,766 bytes. The local reports are `pr511-baseline-final`
  and `pr511-merge-3` under the plugin's ignored `.test-work/reports`.
- Forty-three scoped upstream geometry, Sloppy parity and CSV cases passed.
  Four selected owned cases passed, covering legacy ellipse types and label
  dimensions plus multi-line Markdown clipboard behavior. Fork type checking
  passed.
- All 25 upstream ellipse editing cases passed. The two resize test
  failures for the `Large` label also failed on the exact fork parent.
  The inherited Stats driver looked inside the mount container for a menu
  now portaled to the document body. All 27 Stats cases passed when the
  diagnostic followed that portal with the original assertions. The raw
  diagnostic retains upstream context menu snapshot and selector failures.
- The development consumer build passed. The inventory and its checker
  verified all 315 reviewed source differences.
- The final candidate passed 275 fork-owned cases and coverage thresholds,
  42 built-artifact browser cases, the packed consumer and the 893-test
  plugin fast suite. Windows ESLint could not resolve duplicate
  `@typescript-eslint` installations on either the candidate or its parent.
- The broad native run passed 339 desktop cases. Four Select all driver
  failures came from a selector that expected the old nested button. With
  the selector corrected, the focused rerun passed the same action in main,
  split, nested-split and popout. It also passed the Full and Tray menu
  cases with Statistics and `M`, and the six-variant minimap case.
- Native tablet Full and landscape Tray passed. Long-press menu tests
  passed in phone and tablet emulation. The broad device run stopped on
  the phone frame-modal drag timeout also recorded with fork `d65838b35`.
  The phone toolbar case timed out in the focused run at its separate
  `V` selection shortcut before opening the menu. Both runs restored the
  test vault. See `pr511-regression` and `pr511-native-final` in the
  plugin's ignored report directory.

The menu cases run with `npm run verify:obsidian -- --context-menu --issue-regressions --minimap`
from the plugin checkout. Physical touch, macOS and Linux remain separate
validation environments.
