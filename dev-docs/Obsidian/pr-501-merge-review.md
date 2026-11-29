# PR #501 elbow arrow inside bindings

Fork parent `7f405b7325bd983c0ea0817939c94b9354547c72`, upstream
`a0d99e7191a5a0c6c08268c7a3742a36bb5c0fe6`, and merge base
`f4e5226a3d84d51758e5967c23674f3671c11ea5`. Review all upstream paths, including
those that merged without conflicts.

| Incoming path | Resolution and Obsidian contract |
| --- | --- |
| `packages/common/src/keys.ts` | Adopt the `Shift` key name. Its only new editor consumers recompute arrow previews. |
| `packages/element/src/Scene.ts` | Forward the new transient endpoint options. Preserve fork frame-aware insertion and the custom highlighter insertion index. OBS-014/029. |
| `packages/element/src/arrows/helpers.ts` | Adopt stationary modifier-key recalculation for click-to-place and endpoint drag. |
| `packages/element/src/binding.ts` | Take upstream inside binding, commit-time target bookkeeping and anchor handling for existing bindings. |
| `packages/element/src/elbowArrow.ts` | Take inside routing and skip hover hit tests when the endpoint stays inside. |
| `packages/element/src/linearElementEditor.ts` | Take upstream pointer/keyboard modifiers and transient endpoint options. Existing plugin `refreshAllArrows()` still calls `movePoints()` using stored fixed points and the existing midpoint option. |
| `packages/element/src/mutateElement.ts` | Pass the transient endpoint flags into routing. The flags never become serialized arrow fields. |
| `packages/element/tests/binding.test.tsx`, `packages/element/tests/elbowArrow.test.tsx` | Take the incoming coverage for Alt/Shift previews, retargeting, cancellation, conversion and routing. |
| `packages/excalidraw/actions/actionFinalize.tsx` | Cancel uncommitted elbows and remove the start target's reverse binding. Preserve the fork's freehand finalization exception and mobile button styling. OBS-014/022/024/029. |
| `packages/excalidraw/actions/actionProperties.tsx` | Keep both imported types. `ExcalidrawFrameElement` is used by the marker frame action, and `FixedPointBinding` supports upstream conversion. Keep custom stroke, font, frame and toolbar behavior. OBS-015/022/024/026. |
| `packages/excalidraw/components/App.tsx` | Adopt stationary Alt/Shift previews without changing host keyboard handling, owner-document integration or host pointer logic. |
| `packages/excalidraw/renderer/interactiveScene.ts` | Omit midpoint dots while an elbow binds inside. Keep the fork's thinner binding highlight and host-aware selection/contrast colors. OBS-027. |
| `packages/excalidraw/types.ts` | Accept the optional transient `suggestedBinding.inside` hint while retaining host props and state extensions. |

Obsidian's Automate API continues to create bindings through the existing
`FixedPointBinding` representation. `ExcalidrawView` continues to call the
public arrow refresh, whose routing options stay transient. The incoming
code reuses the existing `inside` mode and fixed point. No saved-scene schema
or host adapter change is required, and the overlapping code still has active
Obsidian consumers. The upstream PR leaves plain-arrow drag bookkeeping for
a separate patch. The merge keeps that scope.

## Validation

- The inherited binding and elbow suites passed 76 cases, with one existing
  skipped case. The mounted regression passed with the incoming conversion
  and failed at the anchor assertion with the fork parent's conversion code.
  The previous code snapped both inside fixed points outside their targets.
  The owned suite passed 266 tests. Both typechecks passed. Focused lint
  reported zero errors, with warning signatures identical to the fork parent.
  All 15 inventory checker tests passed and 299 differing paths match.
- Both built browser artifacts passed all 40 cases with zero browser errors,
  including Alt/Option+Arrow navigation in full, tray and compact layouts.
- Native Windows Obsidian passed the main-window and popout cases in the
  dedicated vault. Trusted mouse and keyboard input showed an inside preview
  on stationary Alt, committed the endpoint on click, moved the reverse
  binding only on drop, and removed an uncommitted start binding on Escape.
  The public refresh and save/reopen preserved the exact inside fixed point.
  Startup, JavaScript errors, source stability, teardown and baseline
  restoration gates passed. The first run timed out on the drag preview and
  restored the vault. The passing rerun checked handle hover and capture and
  dispatched motion with the button held.
- Fork ESM, Obsidian artifacts and declarations, consuming plugin production
  and development builds, and all five bundle tests passed. The four native
  artifact hashes match the browser reports. The plugin source was
  `1be331351695e89517d94a75faa5f1b502344421` and the Extras source was
  `2623016ab1bf0685911848748cf2d2f2d3e91d29`. The production `main.js` is
  5,002,579 bytes, SHA-256
  `c752cb2aadf7216196959994be9d736fd009a7d7c9a78487ade92807f4839dd1`.
  The source fingerprint recorded before this documentation closeout was
  `43597f7e22118a71d2e8cbe8ccfb7e7a506ce7acfeac24de2d8cf763963b6a54`.

Local results are in `.test-work/pr501-owned` and `.test-work/pr501-browser`
in the fork, and `.test-work/reports/pr501-native-2` in the plugin checkout.
The remaining platform-sensitive check is the same stationary preview,
retargeting and cancel sequence with Option in native macOS. Physical touch
and stylus were outside this focused desktop check.
