# PR #508 display-scale export and Mermaid chunk retries

The fork parent is `1ff222f3d1372bb95b6e0ede798e6d85f0491475`. The incoming parent is `597a2c8fcbfba4f99d3a4d3b0758c663eb18657c` and the merge base is `6515c7d22aae3a65a3d2906e35896a0e7ad61672`. The review covers all 16 incoming paths, including clean auto-merges.

| Area | Merge resolution |
| --- | --- |
| Image export (OBS-018) | The standalone editor offers its owning display's scale and reports output dimensions. A registered Obsidian host keeps the 1× editor default, including initialization and resets. The plugin hides the built-in dialog and continues to own the 0.2×–7× slider in 0.1× steps. Explicit scales and saved values continue to flow through the public export pipeline. |
| Mermaid (OBS-003/004/030) | The standalone web app uses the upstream lazy import and retries the converter or diagram chunk when it fails online. The npm fork and single-file Obsidian artifacts compile out that import. A registered host still uses the established Extras activation, error state and converter, including after a retry. Quote recovery keeps the original syntax error. A module-load failure goes directly to load-error handling. |
| Tooltips and window ownership (OBS-021/033) | Keep the fork's document-local tooltip state and honor upstream's numeric delay using the trigger document's clock. Retain the cross-document isolation and image decode tests alongside the new owning-display test. |

The host contracts and their protocol versions remain the same. The native export control continues to use the plugin's own settings and export functions.

## Verification

- The standalone app and both fork package targets built successfully. The generated fork JavaScript contains no standalone Mermaid dependency. Full fork and owned declaration type checks passed.
- The standalone display scale, pixel dimensions, Mermaid retry and terminal load error, and numeric tooltip delay passed. The two older Mermaid snapshots still expect upstream sample text, icon styling and preview markup. The fork presentation and snapshots were preserved.
- All 21 selected Obsidian source tests and all 42 production and development browser checks passed. The export source test preserved the 1× host default and verified the raster dimensions at 4.7×.
- All eight selected native Obsidian checks passed against plugin source `054e6352`, including export scale frontmatter and offline Mermaid conversion through Extras. The isolated vault was restored. Production `main.js` is 5,129,387 bytes.
- The inventory comparison matched all 313 reviewed paths.
