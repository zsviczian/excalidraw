# PR #502 font providers and elbow routing

Fork parent `c37f5bf421c64f8ad8f7af1c2bcaead136711676`, incoming
`ea74995af2260a06eae269a4fc814d7b574dbd71`, merge base
`a0d99e7191a5a0c6c08268c7a3742a36bb5c0fe6`. The two incoming changes are
the elbow routing fixes and extended font support.

| Incoming paths | Review |
| --- | --- |
| `packages/common/src/{constants,font-metadata,utils}.ts` and common tests | Adopt qualified font families and shared metadata lookups. Preserve four picker slots, fork realm helpers and the reserved numeric Local Font identity in already published runtimes. Legacy font metrics remain replaceable outside the immutable built-in table. |
| `packages/element/src/{binding,collision,elbowArrow,linearElementEditor,newElement,renderElement,textMeasurements,textWrapping,transform,types}.ts` and element tests | Adopt elbow reachability and wrapping, render and measurement changes. Retain the fork's absolute text font sizing and element metadata. The existing declaration name `FontFamilyValues` remains an alias for the widened family type. |
| `packages/excalidraw/actions` and `components/App*` | Adopt upstream font resolution, preview rollback, deferred reflow and paste flow. The Obsidian host still loads all pasted scene fonts and retains existing styles-panel, pen, frame, clipboard and text integration. |
| `components/FontPicker`, `TopPicksDnD`, `LayerUI`, `QuickSearch`, `ScrollableList`, `UserList`, icons, hooks and English strings | Adopt upstream catalog, search, providers and categorized list. The Local Font icon moves to the catalog. The old list delta retires. Preserve Obsidian's four picks and wrapping/stroke controls. |
| `data/{index,resave,restore}.ts` | Preserve provider-qualified scene identities. The plugin-supplied migration applies to saved ID 4, including existing picks and the active font. A missing file keeps its ID. Existing custom picks retain their order. |
| `fonts`, `obsidianUtils.ts` and `scene/export.ts` | Preserve explicit popout/worker font sets, CJK/vault lookup and non-WOFF2 full-face SVG embedding. Use upstream provider metadata, private CSS names and export resolvers. The paired plugin supplies a vault provider. Google catalog wiring is confined to the web application. |
| Package entry, declarations, build scripts and `packages/utils` | Export both the upstream provider contracts and existing fork APIs. Keep separate ESM and four Obsidian artifacts. Leave package version and dependency handoff for a coordinated release. |
| Web application and test assets | Adopt upstream web-app catalog and test changes. Keep the separately owned Obsidian integration harness. |

The paired plugin remembers the original vault path to migrate drawings opened
after users reassign slot 1. It removes the separate fourth-font picker and
document registration. Text in a missing font uses fallback rendering. The
vault event refresh retries a transiently unavailable font without recording a
permanent provider failure.
