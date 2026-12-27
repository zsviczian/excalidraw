# Obsidian fork inventory

This directory records **why this fork differs from Excalidraw upstream, who consumes each difference, and the evidence required to remove it**. It is part of the maintained repository, not an instruction to freeze the fork at this snapshot. Prefer upstream behavior, then a plugin-side adapter, then the smallest necessary component change.

## Start here

| Document | Purpose |
| --- | --- |
| [Customization catalog](customizations.md) | 40 stable `OBS-xxx` behavior/maintenance groups, implementation owners, consumers, upstream overlap, and retirement gates. |
| [Integration and compatibility contracts](contracts.md) | Exact host protocols, extra props and APIs, saved data, public scripting, and artifact constraints. |
| [Decustomization backlog](decustomization.md) | Ranked source-proven cleanup, conditional migrations, non-candidates, and correctness debt discovered during review. |
| [File ledger](file-inventory.md) / [JSON](file-inventory.json) | All 322 currently differing source paths, including unmarked differences and observed absences. JSON is the editable ledger. Markdown is generated. |
| [Validation and merge playbook](validation.md) | What was actually verified, existing regression tests, missing runtime evidence, and behavior-specific gates. |
| [Obsidian runtime testing](OBSIDIAN_RUNTIME_TESTING.md) | Guarded CLI test-vault deployment, exact-build desktop smoke, reports, and feature-specific host probes. |
| [Local audit checker](audit.py) / [checker tests](test_audit.py) | Dependency-free, offline source accounting; detects changed, new, or retired differences and stale tree fingerprints. |

Repository policies remain in [AGENTS.md](../../AGENTS.md) and [CONTRIBUTING.md](../../CONTRIBUTING.md). This inventory documents existing deviations even when they do not yet comply with those policies; it does not silently approve them.

## Reviewed merge checkpoints

### PR #524 generated iframe hardening

The current upstream inventory baseline is `65d0ecd9010eb5aaba3e504ca7c5bf851e36489e`.
The [merge review](pr-524-merge-review.md) records the generated HTML trust
boundary and the retained Obsidian webview, provider and data-link routes.

### PR #520 line previews and lasso rendering

The historical upstream inventory baseline is `c2afe49b0c37eef1983e65fc6a4a15d873a1fd0c`.
The [merge review](pr-520-merge-review.md) records the drawing and lasso tests,
the retained trail offset correction, and the static-canvas state conflict.

### PR #519 tiled PNG exports

The historical upstream inventory baseline is `9743fa54f920249a594305c9306e8204b6dbeaf7`.
The [merge review](pr-519-merge-review.md) records the legacy PNG adapter,
marker filtering, dialog changes and validation.

### PR #518 render scheduling and editing fixes

The historical upstream inventory baseline is `0d0121807d4ba7ec50b87f70f2cfcb9dc8817a91`,
the head of [PR #518](https://github.com/zsviczian/excalidraw/pull/518). See the
[merge review](pr-518-merge-review.md) for the retained host behavior,
retirements, and validation evidence.

### PR #515 toolbar folding priorities

The historical PR #515 inventory baseline is
`0d9da45cd4662f75a024acaf31d35f4384b1df40`, the head of
[PR #515](https://github.com/zsviczian/excalidraw/pull/515). Obsidian adopts
the upstream priority order and retains the Image menu, Tray tool controls,
and owner-window resize handling. The browser matrix verifies priority and
selection via More tools in Full and Tray, including popouts.

### PR #513 collaboration updates and editor integration

The historical PR #513 inventory baseline is
`1a5b7f4e99f65895865e79f2aeb9e8d73d3d9518`, the upstream parent of
[PR #513](https://github.com/zsviczian/excalidraw/pull/513). The ten
previously inventoried source paths touched by that merge adopt the incoming
upstream patch and retain their Obsidian differences. The shared desktop
regions and picker updates merge cleanly onto that revision.

### PR #512 arrow labels and utility declarations

The [review](pr-512-merge-review.md) compares against incoming
`02fbf77ded170d9405ca7c4b94f30c4652d8278a`, the historical baseline for PR #512. Obsidian adopts the arrow-label hit fix and retains its own linking
and single-user integration. Utility declarations include the fork's export adapters.

### PR #511 context menus and pie slices

The [review](pr-511-merge-review.md) compares against incoming
`f50332d53b64180fa3907308a477120cf9559632`, the historical inventory
baseline for that merge. Obsidian uses the upstream menu and Arrange submenu in Full and
Tray, with its existing actions and drawing preferences.

### PR #508 display-scale export and Mermaid chunk retries

The [review](pr-508-merge-review.md) compares against incoming
`597a2c8fcbfba4f99d3a4d3b0758c663eb18657c`, the historical inventory
baseline for that merge. The standalone app adopts both changes. Obsidian keeps its export
scale policy and obtains Mermaid through Extras.

### PR #506 Sloppy renderer and command palette

The [review](pr-506-merge-review.md) compares the fork with incoming
`6515c7d22aae3a65a3d2906e35896a0e7ad61672`, the historical comparison baseline.
Sloppy retains every named custom pen fill, including dots, dashed
and zigzag-line. The fork bundles it in its published and Obsidian artifacts.

### PR #503 pnpm and editor regions

The [review](pr-503-merge-review.md) compares the fork with
`548eff0c3dedbee7a1839f66940098e65d9446a2`, the incoming PR #503 parent.
This is the historical comparison baseline for PR #503. Full and compact use upstream
regions. Obsidian keeps its tray, mobile controls, host actions and appearance.
The fork's workspace uses pinned pnpm; the consuming plugin still uses npm.

### PR #502 extended fonts and elbow routing

The [review](pr-502-merge-review.md) compares the incoming
`ea74995af2260a06eae269a4fc814d7b574dbd71` with the fork's #501 merge.
The host can migrate legacy font ID 4 to a provider-qualified vault font.
The incoming catalog and SVG font pipeline handle additional vault fonts.
Use this incoming commit for the current inventory comparison.

### PR #501 inside bindings for elbow arrows — 2026-11-29

The [review](pr-501-merge-review.md) traces all 14 incoming paths against
`a0d99e7191a5a0c6c08268c7a3742a36bb5c0fe6`. Adopt upstream Alt/Option elbow
preview, binding, cleanup and conversion while retaining Obsidian frame
actions, pen and renderer behavior, and the public arrow refresh method.
Use this incoming commit for the current inventory comparison.

### PR #500 SVG font subsetting and clipboard preference — 2026-11-27

The [review](pr-500-merge-review.md) compares all 22 incoming paths against
`f4e5226a3d84d51758e5967c23674f3671c11ea5`. The upstream WOFF2 memory fix applies
to the Obsidian export path. Standalone paste uses upstream AppState, while
Obsidian keeps its existing shared device preference and Markdown import.

### PR #499 remembered multiline paste — 2026-11-25

The [review](pr-499-merge-review.md) compares all five incoming paths against
`b55c9ee92e0cb81429041871d57fbbf10d1b443a`. Obsidian preserves separate raw
Markdown lines for link and image processing and the existing phone split
action. Ordinary desktop multiline paste adopts upstream's remembered split/join
choice.

### PR #497 upstream multiline paste and frame groups — 2026-11-24

The [review](pr-497-merge-review.md) accounts for ten incoming paths and the
clipboard conflict against incoming `eaa7fa32a6645ae9da57eda548e838d0e2a024a1`.
Ordinary paste uses the upstream split action. Obsidian Markdown keeps
line-wise link/image import, and the text factory replaces redundant
clipboard raw-source assignments.

### PR #496 upstream autofocus adoption — 2026-11-22

The [review](pr-496-merge-review.md) compares fork parent `9de2cfd39`, merge base `2c3dcc06e` and incoming `9c2e462ec23e54c4cf0493328840d6a27191c674`. Only two incoming paths changed. Adopt the now-upstream focus guard without the redundant local fingerprint, preserving the body portal and migration/tooltip tests. The incoming commit is the historical inventory baseline for PR #496. Validation is recorded in the review. No version, publication or dependency change.

### PR #491 focus/sync/teardown and upstreamed frame fix — 2026-11-19

[The review](pr-491-merge-review.md) accounts for all 70 incoming paths against
`2c3dcc06ec807e81ab9437eceb1a8f7a3c590743`, fork parent `fd6fb4fc7` and merge
base `d732d4f3d`. Retire the complete groups.ts fork delta now accepted upstream
as #12692. Adopt window-blur continuation, remote text reconciliation and editor
teardown, preserving editable Markdown at the new external-scene update point.
Keep existing resize, marker, host and saved-data contracts. All **1,614 canonical
cases pass** (1,142 portable, 312 native core and 160 devices), with matching
source/artifact identities, cleanup, baseline and window restoration. Production
and development plugin builds pass at 5,218,572 production bytes. The
[results](pr-491-results.json) retain earlier failures, guarded window-geometry
recovery and platform limits. Version 0.18.148 is carried forward
unchanged. Use the incoming commit above for the current inventory comparison;
older checkpoints below retain historical evidence.

### PR #486 wrap/frame selection and history - 2026-11-15

[The review](pr-486-merge-review.md) accounts for all eight incoming paths against
`82190fb28f58070b34b4017e70c0e2e83701a8e3`, fork parent `f4f810960` and merge base
`9e9621b87`. Adopt upstream retained containers, discovery and index restoration;
port only the host link ownership points to their new conditional owners.
Source negative controls reproduce link loss and the old redo-order defect.
All 1052 portable, 468 required native and six focused main/popout
W cases pass, with matching runtime hashes and cleanup/restoration. Package
publication and version changes remain deferred. Use the incoming commit above
for inventory comparison.

### PR #485 caret zoom and editor resizing - 2026-11-15

[The review](pr-485-merge-review.md) accounts for all twenty incoming paths against
`9e9621b873c695e08d87ad7e1358306496d11aaf`, fork parent `5a91f0c00` and merge base
`82d5847e5`. Adopt upstream caret anchors and editor transforms, retaining live
host zoom policy and Markdown/suggester/theme/tray contracts. Retire two local
width-rounding overrides in favor of upstream's growing/wrapping distinction.
Eight focused source cases and all 26 browser cases pass, including the
maintainer-approved two-line resize-unmount cleanup. Acceptance passes 1,041
portable, all 468 required native and six focused native text cases, with matching
runtime artifact hashes and cleanup/restoration. The outer coordinator timeout
was recovered from completed native/portable reports; see the review. Preserve
the exported text helper's two-argument call.
That historical checkpoint used the incoming commit above. The newest reviewed
checkpoint supplies the current inventory comparison. Package
version, publication and dependency changes remain deferred.

### PR #484 / plugin PR #3052 targeted follow-up - 2026-11-14

Two fingerprinted YouTube transport exclusions use the existing iframe fallback;
OBS-016/033 and D12 account for this partial decustomization. Upstream comparison
remains `82d5847e57dcb6fb5982833ea9ec2137fe0b2bd5` and the ledger remains 276 paths.
The paired checkpoint passes 1,023 portable and all 468 required native cases,
including the separately fixed plugin table/phone controls and PNG lifetime.
A final plugin-only held-P guard has fresh fast/focused native evidence.
[Validation](validation.md) distinguishes these checkpoints and retains earlier
failures, physical-device/YouTube/Escape limits and the unpublished handoff.

### PR #483 minimap and zoom menu - 2026-11-13

[The review](pr-483-merge-review.md) covers all 37 incoming paths against
`82d5847e57dcb6fb5982833ea9ec2137fe0b2bd5`, fork parent `9108457500`
and merge base `701b901a0`. Keep full/tray/compact support, live host limits
and the single offline artifact; retire only the old ZoomActions trayMode prop
and wrappers. 1004 portable cases and six focused native minimap variants pass.
Complete native has separately tracked plugin failures; see the review. Use
this incoming commit for the current inventory comparison; prior checkpoints
are historical evidence.

### PR #482 converter 3.6 - 2026-11-05

The [merge review](pr-482-merge-review.md) accounts for all 18 incoming paths
against `701b901a0f1ba3d0b390d9cdf63d112e25abac4b`, fork parent `a46e7001b`
and merge base `dd2f8fc32`. Keep lazy Extras loading and image source semantics;
apply upstream defaults in the actual host dialog adapter. Converter 3.6.0 is
dev-only here and bundled offline by Extras. Service contract 3.0.0, package
versions and the plugin dependency are unchanged. All 876 portable and 387
Windows native cases pass, plus 67 real-Extras dialog assertions and 18 SVG
paint/entry cases. Cleanup/restoration pass. Legacy caller curves are preserved
through Extras' pinned converter pipeline. Physical mobile, other native OSes
and isolated whole-app restart remain separate environments.
Use this incoming commit for the current inventory comparison.

### PR #478 lazy Pele and centered flowcharts - 2026-10-30

The [PR #478 review](pr-478-merge-review.md) accounts for all 13 incoming paths
against `a758e93d6a03e9f995973703cb886850a398a6d3`, fork parent `b2e798f37`,
and merge base `14bb42ede`. Converter 3.1 stays dev-only here and bundled
offline in Extras. Its unreleased service contract stays 3.0.0; no API/package
version or plugin dependency bump. Preserve the host loader, queued/latest
preview and editable-image metadata. No additional retirement is justified.
Ledger: 264 differing paths; complete trees 1350 fork / 1328 upstream.
Use the incoming commit above for the current comparison; older commands below
are historical examples. Validation status and limits live in the review.

### PR #475 Mermaid 3/Pele - 2026-10-27

The [PR #475 review](pr-475-merge-review.md) accounts for all 72 incoming paths against
`14bb42edee3d6fee6be264e3ee78670b3b9cee79`, fork parent `404912c08166`,
and merge base `b7de45e88111`. Preserve protocol-2 loaded/api and editable
image source, copying readonly skeletons; adapt the public arrow refresh's
transient options. Converter 3/Pele stays Extras-provided with component 3.0.0
and an exact consumer check. No Obsidian 1.15 engine or new retirement.

Ledger: **161 modified, 37 fork-only, 39 upstream-only paths**
(237); complete trees: **1325 fork / 1327 upstream**. Seventy-three focused
component tests, CPU export, nineteen plugin and four Extras tests pass.
Windows native core/main-popout image checks and forty-one offline real-Extras
Mermaid assertions pass, including errors/cleanup. Full suite/type failures,
missing TestAssets corpus and physical-mobile/other-platform/cold-start gates
remain explicit. Local integration only; release versions/dependency unchanged.

### Plugin #3008 wheel zoom limits — 2026-10-26

Final combined macOS validation passed all feature scenarios, the JavaScript
error gate and cleanup. Earlier intermittent ResizeObserver failures below
remain historical evidence; this change does not fix that separate issue.

Wheel input and constrained viewports now honor the plugin's live minimum and
maximum zoom. The comparison baseline is `b7de45e88111f5680ae4bb3c3f3541c7d3b279fe`,
the upstream parent already merged by inherited master PR #473. Its arrowhead
work is unchanged here; `shape.ts` still differs only by the previously recorded
inert WeakMap cleanup. The ledger adds the constrained-viewport override and
focused wheel tests, and updates the wheel controller. No release/protocol bump.

Seven focused tests, artifacts/declarations and plugin production integration
pass. Main/popout native wheel and image-bound assertions pass with cleanup;
the overall runner retains known ResizeObserver teardown errors. Full typecheck
has the same three baseline test diagnostics. Required `test:update`: 81 suites
and 1,192 tests pass; 79 suites and 1,458 tests fail, with three errors, 47 skipped
and one todo. Its generated snapshots were restored. Physical mobile and other
desktop platforms remain separate gates. Local artifact deployment does not
publish the next component release or change the plugin's 0.18.144 dependency.

The 2026-10-12 [PR #465 review](pr-465-merge-review.md) compares the resolved merge with incoming upstream `541653c7c9d587d463a47daacff9fb30e45a52e7`. The fork parent is `52e99975d798fc7c252f2662ba9ba225d09b9ee2`; their merge base is `2df993fb397dd6d64625908c9c10337727617f6f`. The ledger contains **163 modified, 30 fork-only, and 39 upstream-only paths** (232 total); complete tree counts are 1,306 fork files and 1,315 upstream files.

All 25 incoming paths were reviewed. Adopt upstream W wrapping, frame membership/clipping and cut fixes, retaining marker guards, host props/APIs, Markdown and link semantics. Bound-link overrides move to upstream's extracted helpers; narrow fingerprinted AppWrap additions preserve links when deleting/restoring containers. A shared rule stays in the existing fork-owned obsidianText module, with five independent regression tests. Two complete file differences retire: bounds' inert comment and actionFrame's redundant theme echo/inert ordinary-frame factory argument. Their history remains under OBS-015/032/036; no complete OBS ID retires. Twelve existing ledger rows and two new rows are reviewed; the already committed 0.18.141 version is acknowledged without another bump. Current JSON provenance reflects this checkpoint; original ZIP provenance stays immutable. [PR #463](pr-463-merge-review.md), [PR #462](pr-462-merge-review.md) and [PR #458](pr-458-merge-review.md) preserve earlier reviews. Validation and limits are in the [merge review](pr-465-merge-review.md).

### W layout follow-up

The 2026-10-12 `fix/wrap-tray-mode-12264` checkpoint adds a shared non-mobile W/menu gate, four layout cases and the requested AGENTS reminder. Current ledger is **164 modified, 30 fork-only, 39 upstream-only paths** (233); tree counts remain 1,306/1,315. The already committed 0.18.142 version is acknowledged. Prior merge evidence above remains historical; current follow-up validation and reproduction limits are in [validation.md](validation.md).

### PR #468 export API merge

The 2026-10-18 [PR #468 review](pr-468-merge-review.md) uses incoming upstream `e1b7aacb356a492aa1e0fc6eb57b8896124027f0`. All 31 incoming paths are accounted for. Legacy export adapters preserve the unchanged plugin interface and community scripts while using the new upstream renderer. Marker filtering is consolidated; frame colors/raw text and image/link semantics remain. Ledger: **165 modified, 32 fork-only, 39 upstream-only paths** (236); complete trees: 1,306 fork / 1,313 upstream files. Prior version 0.18.143 and PR #467 restore changes are acknowledged. No version/publication or plugin source/dependency update. See the review for runtime evidence and remaining validation limits.

### PR #469 cross-document runtime merge

The 2026-10-20 [PR #469 review](pr-469-merge-review.md) compares incoming
`d3a9c2a195182bf65b526ccb7a19de96f4bdfdb3` with fork parent `b743bd52f` and
merge base `e1b7aacb3`. All 79 incoming paths and 23 conflicted files are
accounted for. Upstream AppHost, scoped environments, scheduling and drag
ownership replace equivalent local patches; five entire file differences
retire. Generic document-local tooltips, migration cancellation/readiness,
custom pen/highlighter and saved host behavior remain. Ledger: **161 modified,
33 fork-only, 39 upstream-only paths** (233); complete trees: 1,312 fork /
1,318 upstream files. The focused 88-test lane and Windows native integration
pass; the broad older suite, three baseline test-type diagnostics and remaining
platform/heap gates are explicitly documented. No version/publication/dependency
update or plugin production-source change. Use this incoming commit for the
current audit; older checkpoint commands below remain historical examples.

### PR #471 Instagram and worker-font merge

The 2026-10-20 [PR #471 review](pr-471-merge-review.md) compares incoming
`bee01e3a12812c930109aa91242658709480bbf3` with fork parent `22d40c4a8` and
merge base `d3a9c2a19`. All six incoming paths are reviewed; Fonts.ts is the
only conflicted file. Adopt upstream Instagram and worker-font support while
preserving host paste, embed and Local Font contracts, including the existing
public Document loader argument. No retirement or protocol/version change.
Ledger: **161 modified, 34 fork-only, 39 upstream-only paths** (234); complete
trees: **1,313 fork / 1,318 upstream**. Use this incoming commit for the current
audit; previous checkpoints remain historical evidence. Validation and limits
are recorded in the review.

### PR #472 lazy-module merge

The 2026-10-21 [PR #472 review](pr-472-merge-review.md) compares incoming
`1d4dc2c0e6e476911d0760e9c3cf3694f2d43384` with fork parent `dc5c28baa`
and merge base `bee01e3a1`. All 21 incoming paths and three conflicts are
accounted for. Mermaid remains supplied by the plugin/Extras through the
unchanged protocol-2 `{loaded, api}` service. Upstream dialog status/retry is
adapted privately; generated-text validation now uses that same supplied API,
retiring its redundant local host lookup. Web-app PWA precaching/Firebase
changes do not alter Obsidian's vault/scene loader. Ledger: **160 modified,
35 fork-only, 39 upstream-only paths** (234); complete trees: **1,316 fork /
1,320 upstream**. Use this incoming commit for the current audit. Fifteen
focused tests, local-artifact builds and Windows native image/offline Mermaid
main/popout checks pass; broad suite/type failures remain explicit. No version,
publication or plugin dependency change.

**2026-10-23 published-package correction:** The plugin's duplicated ambient
Mermaid types drifted when 0.18.144 was installed; copying only runtime artifacts
into 0.18.143 had not tested that declaration handoff. The consumer now derives
its host/loader declarations from the installed package and checks them before
production builds. Published-package byte verification and Windows real-Extras
main/popout checks pass. The [review correction](pr-472-merge-review.md) records
scope, evidence and remaining gates. The ledger acknowledges the already
committed 0.18.144 version bump; no new fork production change or retirement.

## Initial scope and baseline

Initial source audit: **2026-09-29**, using the three supplied ZIP snapshots. The archive roots and full SHA-256 checksums are recorded under `original_sources` in [file-inventory.json](file-inventory.json). The ZIP comments were subsequently verified against local Git commit objects; the September 29 fork working tree and the recorded upstream commit reproduced the initial ledger's 230 paths and both complete-tree fingerprints exactly.

| Snapshot | Verified local Git commit matching ZIP comment | Package/dependency evidence |
| --- | --- | --- |
| `excalidraw-obsidian-fork-master.zip` | `c36b852a0acacf556277f71e850f22462a4454a6` | `@zsviczian/excalidraw` `0.18.140` |
| `excalidraw-upstream-master.zip` | `5a406e51875157bece389b9bc92d41ff241d5f3d` | `@excalidraw/excalidraw` `0.18.0` |
| `obsidian-excalidraw-plugin-master.zip` | `bd40308a83c1c278fcdc13afa35ac779c24d90d5` | Plugin `2.2.5`, exact fork dependency `0.18.140` |

The initial fork contains **1,296 files**, upstream **1,307**. The byte comparison finds **163 modified paths, 28 fork-only paths, and 39 upstream-only paths**. The last group consists of two complete example trees and `dev-docs/yarn.lock`. The supplied ZIPs lacked `.git`, but the available checkout now confirms that upstream commit `5a406e51875157bece389b9bc92d41ff241d5f3d` is the merge base and ancestor of fork commit `c36b852a0acacf556277f71e850f22462a4454a6`. Thus the 39 upstream-only paths are verified fork-tree removals relative to that merge base. The example configuration removal is recorded in fork commit `a385293bf` (to fix `yarn.lock`); the docs lockfile was removed in `1d8b33260`. These commits do not prove that every missing example file remains intentionally unsupported. Issue/PR numbers in source comments are historical pointers, not independent evidence that a fix exists in this upstream snapshot. Package version numbers are not ancestry evidence either.

Coverage uses all paths and raw bytes, not just `zsviczian` markers. Binary/non-UTF-8 files, empty files, lockfiles, docs, tests, types, packaging, and upstream-only paths are included. Runtime differences were reviewed by behavior, with consumers traced in the plugin. Unchanged upstream capabilities are discussed only where they constrain a customization or offer a replacement; they are not counted as fork work.

**Initial inventory handoff scope:** new inventory documents/checker and edits to the two root policy files only. That initial handoff changed no production code, dependency, version, generated package, or plugin file. This later runtime-testing checkpoint adds test harness scripts and documentation in the sibling plugin without changing plugin production source. Original ZIP provenance stays immutable. The ledger's current fork hashes reflect the root policy edits; its upstream hashes reflect the pinned upstream snapshot. The inventory's own directory is excluded to avoid recursively hashing the manifest into itself. Root policy files are not excluded. Thus the reviewed source delta remains 230 paths, plus this explicitly self-described documentation/tooling directory.

## How to read evidence

A catalog entry is a behavior group, not one Git commit and not necessarily one file. Large integration points, especially `components/App.tsx`, map to many entries. The file ledger supplies the reverse map so a merge reviewer can start from any changed path.

`P: src/...` in the catalog means a path in the **supplied plugin repository**, not a file in this repository. It is intentionally not a fragile relative link to an assumed sibling checkout. Fork source links are relative to this repository. Source paths plus symbols are the stable references; line numbers would age quickly after upstream extractions.

“Retain” means the supplied sources show a present dependency or compatibility requirement. “Candidate” means a future change is worth evaluating, not that it is safe to delete today. “No current caller found” is a bounded static result over these snapshots, not a claim about community scripts, older vaults, or external consumers. Existing tests are evidence of intended assertions, not of passing execution.

## Maintenance workflow

Read the affected catalog entries before changing source. Maintain the inventory in the same patch as a fork addition, edit, move, retirement, dependency change, or upstream merge. A new feature receives the next unused `OBS-xxx` ID; retain retired IDs permanently. Use the owner role to identify which subsystem and plugin counterpart must review it, not as an assertion that an individual accepted ownership.

For each affected entry, update its rationale, source/symbol ownership, consumer, compatibility class, smallest upstream or plugin alternative, and verification. Update every corresponding file row, including changed tests and styles. A moving behavior keeps its ID and records old/new locations. A removed diff needs an explanation: upstream equivalence, plugin migration, or proved inertness. Keep a retirement note and tests even when the active file row disappears.

### Compare locally

Requires Python 3.10+ only. Run from the fork monorepo root. No dependency installation, network access, source extraction, or production writes occur.

```bash
python dev-docs/Obsidian/test_audit.py
python dev-docs/Obsidian/audit.py --upstream-ref 65d0ecd9010eb5aaba3e504ca7c5bf851e36489e
```

`--upstream` can instead name the supplied upstream ZIP. `--fork` defaults to the repository containing this script and can also name a clean directory or ZIP. Comparing the **original** fork ZIP against the handoff ledger should report the two intentional root-policy edits; use the patched checkout for a clean handoff comparison.

`--upstream-ref` reads a local ref from this repository through `git archive`; it never fetches or checks out code. `--git-repo` can select another local checkout. `--fork-ref HEAD` selects a committed fork tree instead of the dirty working tree when a commit-to-commit comparison is needed. Use the exact incoming commit above for this merge; The merge review records both parents; use `--fork-ref` only when intentionally comparing a committed checkpoint. At the 2026-09-29 review, local `upstream/master` still pointed to September 10. It yielded 304 differing paths and 134 apparent drift findings against the then-maintained fork working tree (137 findings against committed `HEAD`). It was the **wrong baseline**, not evidence of new unreviewed fork changes. A different upstream ref or later fork will require a new review and updated provenance; never accept its hashes automatically.

For Git checkouts, the checker selects tracked and untracked nonignored files using `git ls-files`; tracked ignored files remain included. For extracted directories, use a **clean source tree**: all regular files are scanned except `.git`, `node_modules`, `__pycache__`, and this directory. It deliberately does not ignore binary assets, fonts, examples, lockfiles, or arbitrary build-output names. A dirty extraction can therefore report build artifacts as unreviewed additions. Directory symlinks/files and submodules need explicit handling; the checker rejects unsupported entries rather than silently treating them as ordinary files. Git archive ZIPs can be used for source snapshots.

Exit codes: `0` matched reviewed file and complete-tree fingerprints; `1` drift requiring review; `2` invalid input/tool error. A pass is **not** a runtime, ancestry, test, or release-readiness claim.

### Refresh after reviewing drift

```bash
python dev-docs/Obsidian/audit.py \
  --upstream /absolute/path/to/upstream-root \
  --report /tmp/obsidian-observed-delta.json
```

The report path must not already exist. A report is written even when comparison exits `1`. It contains input paths or local ref/tree IDs and **observed hashes/status only**, not an automatically approved inventory. Review its new/changed/retired rows, then transfer the reviewed hashes and `comparison` tree information to `file-inventory.json`, preserving/updating each human-authored `ids`, `kind`, and `note`. New rows need a classification and rationale; removed rows need a retirement or move record in the catalog. Update source provenance and the review date when the upstream/plugin baseline changes. Preserve previous provenance in Git history or an explicit review reference. Do not leave old ZIP metadata describing a different newly reviewed snapshot.

```bash
python dev-docs/Obsidian/audit.py --render > dev-docs/Obsidian/file-inventory.md
python dev-docs/Obsidian/audit.py --upstream /absolute/path/to/upstream-root
```

No command silently refreshes the reviewed JSON. Root policy changes count as source drift and must be acknowledged just like other documentation differences. Check the inventory directory itself through ordinary diff review and checker tests because it intentionally excludes itself. The checker detects file accounting drift, **not** an inaccurate narrative or an untested behavioral claim.

For upstream merges, use a real merge base and inspect both parents as required by root policy; the two-snapshot checker is only an additional coverage gate. See the [merge playbook](validation.md#merge-playbook) for sequencing and the [retirement backlog](decustomization.md) for small, separately reviewable checkpoints.

## Runtime compaction checkpoint

See [runtime-compaction.md](runtime-compaction.md) for the November and December production packaging changes, size measurements, tests and platform limits. The December checkpoint uses the PR #520 baseline.
