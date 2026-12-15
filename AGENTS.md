# @zsviczian/excalidraw Agent Guide

## Required Reading

Before changing this repository, read these files completely:

1. `CONTRIBUTING.md` — fork policy, fingerprinting, Obsidian artifact contract, and cross-repository handoff.
2. `CLAUDE.md` — upstream monorepo structure and standard commands.
3. [`dev-docs/Obsidian/README.md`](dev-docs/Obsidian/README.md) — persisted fork inventory, source baselines, maintenance workflow, and decustomization gates. Read the linked catalog entries and contracts for the area being changed.

This file adds agent-specific execution rules. If instructions conflict, preserve the stricter rule and ask before expanding scope.

## Repository Purpose

This is a conservative fork of upstream Excalidraw maintained for `zsviczian/obsidian-excalidraw-plugin`. The primary goal is to remain easy to merge with upstream while providing the minimum Obsidian-specific integration that cannot live in the consuming plugin.

- Prefer an upstream-compatible fix when the behavior is generally useful.
- Prefer a plugin-side wrapper, adapter, or hook when the behavior is specific to Obsidian and the component already exposes a suitable contract.
- Change this fork only when the component or its packaging must participate.
- Keep every patch narrow. Do not combine upstream synchronization, refactoring, formatting, dependency updates, and an Obsidian fix in one change.
- Treat unusual existing code as intentional until its upstream and Obsidian constraints have been traced.

## Git And Cross-Repository Scope

The sibling plugin repository is usually `../obsidian-excalidraw-plugin`, but verify the actual workspace path.

- The repositories have independent branches, working trees, release versions, and commits. Inspect both statuses before cross-repository work.
- Preserve user changes and unrelated dirty files in either repository.
- Do not commit, publish, bump a version, merge, or modify the plugin dependency unless explicitly requested.
- Do not hand-edit generated `dist/` output or use it as a source fix.
- Before touching an upstream-owned file, compare the relevant region with the upstream baseline and minimize the fork delta. For an upstream merge, use the exact incoming commit SHA as that baseline.

## Upstream Merge Protocol

Follow [Merging Changes From Upstream](CONTRIBUTING.md#merging-changes-from-upstream) and the [merge playbook](dev-docs/Obsidian/validation.md#merge-playbook) for every upstream merge. Preserving plugin behavior is the top priority, including in files Git merges cleanly.

1. Verify the fork and plugin branches and worktree statuses. Record the fork parent, merge base, and exact incoming upstream commit SHA. For each conflict, inspect the base, fork, and upstream versions (`git show :1:path`, `:2:path`, and `:3:path` while unmerged). Also review changed files with no conflict markers.
2. Inventory every fork difference touched by the incoming change, including unmarked changes. Search the old and new files, callers, exports, tests, styles, and relevant plugin code. Record each difference's purpose, current consumer, and required behavior before editing.
3. Before migrating or retiring a customization, identify how to verify the affected behavior on the pre-merge fork. When existing checks cannot establish runtime behavior or equivalence, add a focused, repeatable CLI-based Obsidian test through the plugin's native coordinator. Run the same scenario against the pre-merge fork and the resolved merge, with the same fixture and settings. Record the source and artifact identities and results.
4. Adopt the upstream structure and keep upstream code verbatim where possible. Use the plugin for Obsidian-specific behavior its existing hooks can support. When the component must participate, put substantial Obsidian-specific logic in a fork-owned file and leave a small, fingerprinted hook, call, or prop in the upstream-owned file. Preserve hook arguments, event ordering, persistence, and document/window scope.
5. Use the merge to remove or narrow customizations in the affected area when incoming upstream code meets the same need or the behavior has no remaining consumer or compatibility obligation. Verify plugin use, public and scripting contracts, and saved-scene compatibility. Record the evidence and validate the affected workflow before retiring the difference.
6. Review the staged result against **both** parents, including auto-merged files. Use the exact incoming SHA for the final fork delta and inventory comparison. Check that each inventoried behavior is accounted for once, every remaining difference is justified, and the staged result is free of conflict markers and unrelated edits.
7. Run the focused checks, Obsidian artifact build, and cross-repository plugin build described below. Test the affected workflows in a live Obsidian test vault when the change affects plugin runtime behavior. Include Desktop (Full), Compact, Phone, and Tray as applicable, and cover all four when the change affects shared UI or layout behavior across them. Exercise the main workspace and popouts when behavior can differ by window. Use mobile emulation for relevant layout and routing checks, and physical devices when the behavior depends on native touch, keyboard, or WebView behavior. An essential failed or unavailable check blocks merge completion unless the maintainer explicitly accepts the documented risk. Report the check status in the handoff even if the maintainer proceeds.

Do not mix documentation-policy edits or opportunistic cleanup into an upstream merge unless the maintainer requested them as part of that merge.

## Maintain The Persisted Fork Inventory

[`dev-docs/Obsidian/`](dev-docs/Obsidian/README.md) is the durable inventory, not a one-off audit report. In the same patch as every added, changed, moved, or retired fork customization (including an upstream merge), update the affected stable `OBS-xxx` entries, file ledger, consumer/compatibility evidence, and validation status. Include unmarked changes, tests, types, assets, packaging, and upstream-only paths; fingerprint searches are not a completeness check.

Run the inventory comparison against the explicitly identified upstream snapshot using the commands in its README. Review drift before refreshing hashes; never make an unexplained difference pass by accepting its checksum. If an upstream checkout is unavailable, state that the comparison remains unverified. The inventory checker is not a substitute for source tests, builds, or a live Obsidian check.

A removal candidate is not permission to remove code. Before retirement, document the replacement or proof of inertness, trace plugin and public scripting consumers, preserve saved-scene compatibility, and record the relevant validation. Keep retired IDs and their replacement/history; never reuse an ID. During an upstream extraction, update old and new file ownership together and account for the behavior exactly once. Keep upstream provenance current and do not infer Git ancestry from ZIP filenames or absent files.

## Fork Fingerprinting

Every fork-specific difference in an upstream-owned file must carry the exact `zsviczian` fingerprint described in `CONTRIBUTING.md`.

- TypeScript/JavaScript single line: `// zsviczian -- reason`
- CSS/SCSS single line: `/* zsviczian -- reason */` or the file's established equivalent
- Inserted block: `// zsviczian START -- reason` and `// zsviczian END`
- When the fork disables or replaces upstream logic, comment out that upstream code and enclose it with `// zsviczian START -- reason` and `// zsviczian END` (or `/* ... */ // zsviczian` for inline/single expressions). This does not require retaining code that upstream itself moved or removed; follow the new upstream owner and preserve still-needed fork behavior there. Retire obsolete fork code only with evidence that upstream now meets its original requirement, as described in `CONTRIBUTING.md`.
- New helper or module: include high-signal documentation explaining purpose, author/fingerprint, references, and why the behavior belongs in the fork.

Prefer the ringfenced files when suitable:

- `packages/common/src/commonObsidianHost.ts`
- `packages/excalidraw/obsidianUtils.ts`
- `packages/excalidraw/obsidianText.ts`
- `packages/excalidraw/obsidianExcalidrawHost.ts`
- `packages/common/src/commonObsidianUtils.ts`
- `packages/excalidraw/css/obsidianStylingOverrides.css`
- `scripts/buildObsidianPackage.js`
- `packages/excalidraw/obsidianEntry.ts`

If an upstream component must change, keep a small, fingerprinted integration point there and put substantial Obsidian-specific logic in a fork-owned file.

## Obsidian Build Contract

The standard ESM package and the Obsidian artifact are related but distinct outputs. The retired UMD/webpack build must not be restored.

Run from `packages/excalidraw`:

```bash
pnpm build:obsidian
```

The command must emit exactly the consumer-facing JavaScript and CSS modes under `packages/excalidraw/dist/obsidian/`:

- `excalidraw.production.min.js`
- `excalidraw.production.min.css`
- `excalidraw.development.js`
- `excalidraw.development.css`

Runtime requirements:

- JavaScript is one browser-compatible, function-evaluable artifact with no runtime chunks.
- Production is minified and map-free.
- Development JavaScript retains debugger-friendly original sources; development CSS omits the redundant nested source map.
- React, ReactDOM/client, and both JSX runtime entry points stay external. The host provides matching private packages and may render roots in multiple documents when it supplies each editor's stable `ownerDocument`.
- Never depend on or assign `window.React` or `window.ReactDOM`.
- Preserve `window.ExcalidrawLib`; it is a documented compatibility API.
- Mermaid stays external and is loaded lazily through `getSharedMermaidInstance()` and Excalidraw Extras.
- Required assets work offline. Assistant UI fonts are bundled. Lazy CJK subsets are the intentional exception.

`pnpm run prepack` must continue to include both the normal ESM outputs/types and the four Obsidian files in the npm tarball.

### Maintainer-Coordinated Package Release

Do not use the monorepo-root `pnpm release` workflow for an Obsidian-fork-only release. That script rewrites and publishes the upstream package set (`common`, `fractional-indexing`, `math`, `element`, and `excalidraw`), not only `@zsviczian/excalidraw`.

When the maintainer explicitly requests a fork package release:

1. Commit the implementation checkpoint before changing the package version.
2. Bump only `packages/excalidraw/package.json` in a separate release checkpoint.
3. Run the package-local `pnpm run prepack` so both ESM/types and Obsidian artifacts are rebuilt.
4. Create and inspect the package-local npm tarball. Verify its version, generated host declarations and protocol exports, and all four `dist/obsidian` artifacts.
5. Publish only `@zsviczian/excalidraw`.
6. In the plugin repository, update the exact dependency, run `npm install`, build, and smoke-test against the published artifact before committing the consumer handoff.

The normal rule remains unchanged: do not bump, package, publish, or update the consumer dependency without explicit maintainer authorization.

## React And Window Ownership

The component may be evaluated per window or once and used to create independent React roots in multiple Obsidian windows. Each mounted editor receives a stable `ownerDocument`; the React root remains owned by the document in which it was created.

- Avoid module assumptions that require one browser-window singleton or a mutable "current document".
- For new DOM/browser API usage, use `app.ownerDocument` and `app.ownerWindow` instead of globals; without `app`, derive them from the mounted node's `ownerDocument` and its `defaultView`.
- DOM, portals, document events, and layout measurements must use the owning Excalidraw container/document where relevant.
- Do not implement plugin-level persistence here merely because a UI is rendered in a popout. Persistent plugin state is owned by the host adapter and, for existing Obsidian plugin storage, remains in the main application window.
- Keep public or independently consumed host-provided adapters such as text-to-diagram persistence backward compatible unless the task explicitly changes their contract.

## Typed Obsidian Host Boundary

The evaluated fork runtime receives Obsidian-specific capabilities through `ObsidianCommonHostAdapter` and `ObsidianExcalidrawHostAdapter`. This is the only supported plugin-access mechanism inside the fork.

- Do not discover or store the plugin through `window`, `globalThis`, a global Obsidian `app`, `app.plugins`, or a fork-side `hostPlugin` variable.
- Do not add the plugin, its settings object, or an active view to Excalidraw component props or `appState`.
- Keep contracts semantic and minimal. The adapter may answer a question or perform a named operation, but it must not expose the host object graph.
- Put capabilities needed by common or element layers in `commonObsidianHost.ts`. Put Excalidraw-package-only capabilities in `obsidianExcalidrawHost.ts`. Keep view-scoped state out of both registries.
- The host registers adapters once per evaluated window runtime. Components and editor instances consume them but must not configure or dispose them.
- Registration must validate the protocol version and return an idempotent, stale-registration-safe disposer so teardown from an older runtime cannot clear a newer registration.
- Utilities may provide an explicit safe standalone default when the behavior is meaningful outside Obsidian. Required host services must fail with a descriptive error rather than use plugin discovery or an implicit compatibility bridge.

A strong reference held by an adapter is acceptable only for the lifetime of its registered window runtime. Memory safety comes from deterministic host-owned disposal, not from weakening the adapter type or hiding the reference in a global.

### Internal Protocol Compatibility

The two Obsidian host adapters are internal protocols paired with the consuming plugin's exact package dependency. They are not required to support arbitrary mismatches between historical plugin and fork versions.

- A breaking contract change must increment the affected protocol constant and update fork behavior, focused tests, generated declarations, the plugin adapter, and its ambient runtime declaration in one coordinated checkpoint.
- The consuming plugin should fail fast when the required boundary is missing or incompatible. Do not preserve `hostPlugin` or other legacy discovery fallbacks solely for cross-version mismatches.
- This exception does not weaken compatibility requirements for serialized scenes, public Excalidraw exports, documented scripting surfaces, or independently consumed adapters.

### Host Boundary Type Ownership

The fork declarations are the canonical source for host contracts and related Excalidraw concepts.

- Export adapter interfaces, disposer types, and protocol constants through generated package declarations.
- Reuse existing types such as `EditorInterface["formFactor"]` and `StylesPanelMode`; do not repeat equivalent string unions or structural interfaces.
- When the plugin models the evaluated `window.ExcalidrawLib` surface, it should import or derive these published types rather than maintain a second property list.

## Radix Portals

`packages/excalidraw/components/ObsidianRadixPortal.tsx` moves selected floating UI to the owning document body to avoid fixed-position displacement in popouts.

When changing a menu or popover:

- Remember that body-portaled content loses its original component ancestors. Do not rely on ancestor selectors for specialized styles; put a stable class on the content itself.
- Remember that body-portaled content exits modal stacking contexts. Set and verify a stacking level above the originating modal where necessary.
- Preserve the Excalidraw bridge class, theme variables, collision boundary, and `data-radix-portal` behavior.
- Test visibility, alignment, collision handling, focus, selection, click-outside, and Escape in the main window and popouts. Include narrow/mobile layouts when available space changes behavior.
- Distinguish data failures from presentation failures. A trigger rendered from loaded data is evidence that loading succeeded even if its portaled menu is invisible.

## Coding And Documentation

- For full desktop/tray layout behavior, use `isFullPanelMode(app)` from `obsidianUtils.ts`; a `"full"`-only check excludes the tray. Include compact/tablet explicitly when supported, and test shortcut availability separately in mobile layout.
- Follow upstream TypeScript, React, Sass, import, and formatting conventions in the touched area.
- Use TSDoc/high-signal comments for exported APIs, new fork helpers, package-loading logic, and non-obvious compatibility workarounds.
- Preserve public Excalidraw exports, serialized scene compatibility, and independently consumed host adapter contracts. Apply the coordinated internal-protocol rule above to the paired Obsidian host adapters.
- Avoid broad file moves or naming cleanup in behavior fixes.
- Search all imports, callers, styles, tests, and package exports before changing a shared component or type.
- Do not add network dependencies or remote code loading. The host-provided Mermaid integration is not a network loader; lazy CJK asset fetching is the narrowly scoped network exception and is not precedent for other assets.

### Trusted Optimization Bypasses

An optimization that skips normal validation, normalization, or sanitization
must retain the safe path as the default.

- Make authorization call-scoped and ephemeral. Do not persist a `trusted`,
  `normalized`, or equivalent marker in scene data or `BinaryFileData` merely
  to avoid repeated work.
- Require the host that produced or inspected the payload to identify the
  eligible inputs. Inputs absent from that explicit authorization must execute
  the unchanged safe path.
- Preserve the existing API call form when doing so is inexpensive. Add an
  options form rather than forcing unrelated consumers to change.
- Keep the bypass narrow enough that its complete data flow can be reviewed:
  who certifies it, how identity is matched, how long authorization lives, and
  where the normal path remains intact.
- Test both a certified input and an ordinary/untrusted input. A faster trusted
  case is not sufficient evidence that the fallback still works.

## Validation

Use Node.js 22 or newer and pnpm. If `pnpm` invokes a different Node installation through Corepack, fix the toolchain before attributing the failure to source code.

After every Obsidian component or packaging source change, run immediately:

```bash
pnpm build:obsidian
```

Also run the most relevant focused tests, formatting/lint checks, and:

```bash
pnpm test:typecheck
```

Host-boundary unit tests must run without Obsidian or the plugin. Configure small structural fake adapters and cover standalone defaults or required-service errors, capability forwarding, protocol rejection, idempotent disposal, and protection against a stale disposer clearing a newer registration. Plugin-dependent behavior belongs in the cross-repository integration pass, not in these unit tests.

If a repo-wide command fails because of unrelated baseline errors:

- report the failure accurately;
- confirm whether any diagnostic references a touched file;
- run the narrowest useful validation for the changed area;
- do not fix unrelated backlog unless requested.

For integration validation:

1. Temporarily copy the four local `dist/obsidian` artifacts into the sibling plugin's ignored `node_modules/@zsviczian/excalidraw/dist/obsidian/` directory without changing its dependency declaration.
2. Run `npm run build` in the plugin repository. Run `npm run dev` too when debugger payloads or development CSS changed.
3. Test cold startup, plugin reload, normal editing, main-window and popout behavior, popout teardown, offline operation, and the feature-specific workflow. For adapter settings, confirm a setting changed after registration is observed without recreating the runtime.
4. Record the plugin `dist/main.js` byte size after component or packaging changes.

Copying local artifacts proves only the unpublished integration checkpoint. If
the plugin source consumes a new fork API, the plugin's durable handoff is not
commit-ready until the published package containing that API is installed and
the plugin's exact dependency and lockfile are updated. A maintainer may still
request an explicitly paired intermediate commit, but it must not be described
as release-ready.

End every handoff with a risk-based manual test list. State the most likely regression and which platforms/windows require separate testing.

## Default Decision Rule

When uncertain, choose the solution that:

1. changes the fewest upstream lines;
2. keeps React and Mermaid external;
3. preserves offline and popout behavior;
4. maintains public and serialized compatibility;
5. can be built and tested as one small checkpoint; and
6. will create the least friction during the next upstream merge.
- When overriding properties of an existing type, prefer `Merge<Base, Overrides>` from `@excalidraw/common/utility-types` over `Omit<Base, keyof Overrides> & Overrides`.


## Automated Obsidian fork suite (PR #477)

### Required regression coverage and execution

- Choose validation from the actual behavioral delta before launching a runner, and state the risk and smallest sufficient checks. An "upstream merge" label alone never requires full profiles. When upstream adopts executable code already present in the fork and the resolution only removes its fingerprint/comments, treat it as mechanical: compare both parents, maintain the inventory and run required builds; do not run full portable/native suites. Escalate only for a concrete broad or unresolved behavioral risk, or explicit release acceptance. Preserve unrelated failures without expanding a mechanical task to investigate them. A maintainer's instruction to limit or stop testing takes precedence.
- Every behavior-changing feature, fix or refactor must add or extend fork-owned executable tests for the intended customization and affected upstream workflows. For fixes, retain a failing-before/passing-after reproduction. Preserve existing assertions and assess unexpected deviations individually; do not bless snapshots or rewrite upstream tests to make a fork-specific expectation pass.
- For behavior changes, run affected focused tests, lint/type checks and the required Obsidian build at each implementation checkpoint. Use `pnpm test:obsidian:coverage`, `pnpm test:obsidian:types`, both package builds, `pnpm test:obsidian:package` and `pnpm test:obsidian:browser` as appropriate to the selected risk, as documented in `tests/obsidian/README.md`; the full set is required for broad/uncertain changes and coordinated release acceptance. Update the relevant OBS contracts, test mappings and reviewed inventory in the same change.
- For changes affecting actual Obsidian editing, assets, host adapters, window ownership/lifecycle or packaging, select the affected native scenarios. Use the complete `npm run test:native` profile when impact is broad or unresolved, for a coordinated release, or when validating a new Obsidian release/alpha. Merely touching one of those areas does not require the complete profile. The coordinator builds current selected sources and verifies artifacts in its repository-local vault. Required repeat counts belong to the explicit acceptance plan.
- Fork source/browser/package CI runs on pull requests and pushes to `master`; actual Obsidian native tests are manually invoked or dispatched through the plugin's isolated runner. They do not execute in the shipped component. Record exact tested revisions, commands, artifacts and unavailable environments; a unit/browser pass is not native integration evidence.
- Documentation-only or demonstrably mechanical edits need relevant inventory/documentation checks, not invented behavior tests. Preserve failed evidence and distinguish discovery from coverage.

Use [tests/obsidian/README.md](tests/obsidian/README.md) for independent source/coverage, actual-browser and packed-consumer regression commands. Current fork behavior is accepted by default; protect intended fork contracts and the upstream workflows touched by them. The independent suite must not depend on upstream test-helper adapters. Historical upstream diagnostics are opt-in investigation, not required PR gates; assess deviations individually before proposing product changes and never auto-accept snapshots. Preserve exact artifact/source identities and type-only exclusions; model/AST discovery is not rendered behavior. Update the OBS ledger and relevant source/browser/native cases for every boundary change. Native hosts remain owned by the plugin coordinator under its session lock.

# Crowdin (translations)

Crowdin is the source of truth for `packages/excalidraw/locales/*.json` (except `en.json`). The GitHub integration reads `en.json` from `master` (Crowdin branch `master`, hence `-b master` on every CLI command) and pushes translations to `l10n_master`; edits committed straight to locale files are overwritten on its next sync.

Workflow for changing translations:

1. Check out `l10n_master` and pull. Older locale files would be imported as extra translations and can override translators' newer fixes.
2. Edit the locale JSON files; keep `{{placeholders}}` and tags intact.
3. Upload each edited language: `crowdin upload translations -b master -l <lang> --import-eq-suggestions --preserve-hierarchy`.
   - `--preserve-hierarchy` is required: without it the CLI looks for `en.json` at the root of the Crowdin branch and fails ("Source file … does not exist"), even though `--dryrun` passes.
   - `-l` takes one language (repeated flags keep only the last); without it, every language is uploaded.
   - `--import-eq-suggestions` keeps translations identical to the English source (key names like `Ctrl`, `Tab`, product names); otherwise Crowdin skips them as untranslated.
   - Uploads land as unapproved suggestions. A string with an approved translation keeps exporting the approved one, so changing an approved translation also needs an approval (Crowdin editor, or the API: add the translation, then `POST /approvals`).
4. Sync back: `crowdin download -b master` in the same checkout. The output matches the integration's files byte for byte, so its next sync finds nothing to push.
5. Check `git diff`: the edited files should match your edits exactly (a mismatch means Crowdin still exports another translation). Commit and push to `l10n_master`; CI recomputes `percentages.json`.
