# PR #524 generated iframe hardening

[Fork PR #524](https://github.com/zsviczian/excalidraw/pull/524)
and [upstream PR #12191](https://github.com/excalidraw/excalidraw/pull/12191).

| Git input | Commit |
| --- | --- |
| Fork parent | `d7743d00cc59341a73f92820f5884305501f0655` |
| Merge base | `c2afe49b0c37eef1983e65fc6a4a15d873a1fd0c` |
| Incoming head and inventory baseline | `65d0ecd9010eb5aaba3e504ca7c5bf851e36489e` |
| Obsidian plugin baseline | `36ce9f0b` |

## What goes through each renderer

| Scene content | Renderer | Compatibility and risk |
| --- | --- | --- |
| Generated HTML and `ExcalidrawAutomate.addIFrame(..., html)` | Excalidraw `iframe` element | Both producers save the same `customData.generationData.html` shape. Both now render in a restricted UTF-8 data document. Existing scripts that depend on the embedding document's base URL, nested frames, form submission, popups, downloads, clipboard or content-initiated fullscreen can lose that behavior. The editor's own fullscreen button still requests fullscreen on the frame element. |
| `addEmbeddable(..., "data:text/html,…")` and saved HTML data links | Plugin `CustomEmbeddable.renderWebView` iframe | Still routes through the host callback. The plugin decodes the data link to a sandboxed `srcdoc` and applies its existing CSP. The generated iframe size limit and permissions do not flow into this path. The two HTML representations have distinct saved forms and security policies. |
| Ordinary websites | Desktop guest webview, or iframe on mobile | The host callback still has first refusal. The desktop guest predicate and ordinary iframe attributes retain their existing behavior. |
| YouTube videos/playlists and Vimeo | Excalidraw iframe | Preserve the Obsidian desktop/iOS YouTube wrapper, direct player and Vimeo exceptions, provider postMessage handling, and player fullscreen. Provider documents such as X/Twitter retain their `srcdoc` branch. |
| Vault notes, PDF, audio and video | Plugin-owned embed renderer | The existing callback and plugin-owned embed reference routing remain in place. Retain the active embed menu, forced rendering, extent/scale compensation and padding. |

Stored HTML and links need no scene migration. Resize/pan preserves the generated
iframe's document; changed generated HTML mounts a new iframe and resets its
transient state. Oversize protection applies to the **encoded URL**, so roughly
1.5 MiB of UTF-8 HTML fits, with less room for multibyte content and CSP overhead.
The cap applies to completed output and to saved HTML from Automate. Streamed
partials use the stable shell and are outside the final URL length check.
Generated documents still support absolute network assets and inline scripts.
The policy restricts browser capabilities and isolates the preview origin.

Upstream's CSP insertion keeps a doctype immediately following HTML whitespace.
An otherwise standards-mode document with an initial comment or BOM can fall
into quirks mode after injection. Responsive or height-sensitive custom HTML
with those prefixes warrants separate verification. The plugin's AI generator
sends completed output. The focused upstream tests cover the streaming shell
and its message handler.

## Resolution against both parents

- **App, OBS-007/016/033/037.** The one conflict was the iframe/webview
  fallback. Preserve host renderer precedence, desktop provider exceptions,
  embed refs (including the public ID lookup), magnification, visibility,
  active menu and scrolling. Adopt upstream generated document encoding, cache
  cleanup, restricted attributes, error overlay, and promise-aware fullscreen.
  The webview predicate explicitly limits guest rendering to embeddables.
- **Element embeddable helpers, OBS-009/010/016.** The clean merge adds
  upstream CSP/permissions helpers. The URL normalizer, HTML data recognition,
  YouTube routing, existing ordinary sandbox policy and placeholder raw text
  stay at their existing owners.
- **Styles, types and package exports, OBS-007/016.** Accept the scoped error
  overlay and hint stacking and additive diagram-to-code error contract.
  Retain fork layout, scale and public APIs. The Obsidian entry re-exports the
  package root.
- **App AI provider, plugin wrapper and inherited tests.** The standalone web
  rate-limit UI and inherited tests use the incoming implementation. In Obsidian
  the extension renderer throws provider failures into the editor's default
  plain-text overlay over a failed generation. The existing host protocol
  supports this handoff.

## Validation and release boundary

The targeted comparison uses the same Automate HTML and data-link fixtures in
main and popout before and after the component change. Browser coverage uses
both actual Obsidian artifact modes, with the desktop guest branch enabled.

- Windows Obsidian 1.16.2 baseline passed 15 scenarios, including both
  `srcdoc` transports and the offline YouTube fullscreen fixture.
  Report `native-26c4247b-d614-4593-ae58-8ef7d19227ae`.
- Windows Obsidian 1.16.2 candidate passed 17 scenarios with strict cleanup
  and baseline restoration. Automate's HTML preview switched to `data:`.
  The host data-link preview continued to use sandboxed `srcdoc`. Provider
  failures rejected with the original plain text, successful HTML survived,
  and offline YouTube fullscreen passed in both windows.
  Report `native-938f7b69-f35b-4b71-a092-11dec2017688`.
- Both built artifact modes passed all 52 browser cases with zero browser
  errors, including the trusted click on the generated iframe's fullscreen
  button and replacement after HTML changes. Report `pr524-browser-final`.
- Full and owned TypeScript checks, 44 focused inherited tests, 288 fork-owned
  tests with coverage, packed npm consumer, inventory comparison and 15
  checker tests passed. The paired plugin production and development bundles
  built. The five production bundle checks passed.
- Frozen candidate plugin `main.js` is 4,674,911 bytes, up 840 bytes from
  the baseline and 567,969 bytes below the release target. Its SHA-256 is
  `b01f55ed6f3503d595a0296360851f1646a732d4b8be2436f7f732a21931f8e9`.
  The candidate fork production JavaScript SHA-256 is
  `634af518f8e53c738a65f65d2beea8a87392107de68c85b8dd960aa71a2fe032`.
  The frozen native report lists all other artifact hashes and both
  producer source fingerprints.

The maintainer accepted deferring physical iOS and Android WebView testing
after Windows and browser validation. Real provider playback and native macOS
remain separate. To close those gaps, open a saved scripted HTML preview and a
data-link embed on a physical iOS and Android device, and exercise a real
provider video and fullscreen in desktop main and popout windows.

The component version and plugin's declared dependency remain at 0.18.157
during local integration.
