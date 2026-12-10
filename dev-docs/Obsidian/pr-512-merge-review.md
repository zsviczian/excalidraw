# PR #512 arrow labels and utility declarations

Fork parent `01647b93d057fa3faa183530141dcb393eebf5f6`, incoming parent
`02fbf77ded170d9405ca7c4b94f30c4652d8278a`, and merge base
`f50332d53b64180fa3907308a477120cf9559632`.

| Area | Resolution |
| --- | --- |
| Arrow labels and text (OBS-009/010/029) | Adopt the upstream hit priority, label threshold, derived label coordinates, and Alt-drag duplication. Keep the existing host raw Markdown and link callbacks, selection adapters and saved text wrapping. |
| Links and touch (OBS-010/023) | Detect touch and pen earlier in the editor. The existing fork predicates still hide element-link actions in the context menu and command palette, and the hyperlink picker still omits the Excalidraw.com element-link button. The plugin's `onLinkOpen` owns link dispatch and prevents the default browser route. |
| Collaboration and renderer (OBS-003/021) | Take upstream batching and cursor playback in the web app and shared editor. The Obsidian entry still uses the shared editor without a room connection, collaborator updates or a collaboration trigger. Keep the owner-window animation loop, read-only host double-click routing, local laser settings and the fork's renderer inputs. |
| Declarations (OBS-004/018) | Take the standalone utils declaration finalizer and include the fork's `obsidianExport.ts` in the emit list. This preserves typed Canvas, SVG, Blob and clipboard adapters. The Excalidraw declaration build still uses its existing configuration and gains the upstream additive cursor types. |
| Test pruning (OBS-025/033) | Accept the upstream pruning, including the duplicate already-pinned FontPicker case. The four-slot fixture still checks already-pinned, reorder and padding behavior. Keep the host footer and raw Markdown edit and paste assertions. |

## Verification

- Fifteen arrow-label cases, 45 cursor and renderer cases and three retained
  FontPicker cases passed. The fork type check passed.
- The Obsidian package and plugin production builds passed. The standalone
  utils build passed declaration finalization. A consumer compiled against
  the emitted package, verified typed export arguments and results, and rejected
  a non-element list. The local utils build skipped TTF generation because
  fonttools was unavailable.
- Windows Obsidian 1.16.0 passed the four Full and Tray context-menu cases
  in the main window and a popout, plus the grouped Obsidian link workflow.
  JavaScript error, source-identity and cleanup checks passed, and the test vault
  was restored. The clean plugin checkout was `a733618469d2bb3019f02fd5f4d389b7e1420e83`.
  Production `main.js` measured 5,125,774 bytes. The local report is
  `pr512-native-final` in the plugin's ignored report directory.

The 0.18.153 release predates this merge. Validation used local, unpublished
artifacts.
