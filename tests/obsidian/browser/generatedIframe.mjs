/** zsviczian -- PR #524: verify generated HTML and Obsidian embed routing in the same built editor. */
import assert from "node:assert/strict";

export async function verifyGeneratedIframe(page) {
  const root = "#generated-iframe-test";
  await page.evaluate(() => {
    const lib = window.__testLibrary;
    const { React, ReactDOM } = window.__testRuntime;
    const container = document.createElement("div");
    container.id = "generated-iframe-test";
    Object.assign(container.style, {
      position: "fixed",
      inset: "0",
      zIndex: "10000",
    });
    document.body.append(container);
    const [frame, website, dataEmbed] = lib.convertToExcalidrawElements([
      { type: "rectangle", x: 40, y: 40, width: 280, height: 190 },
      {
        type: "embeddable",
        x: 360,
        y: 40,
        width: 240,
        height: 190,
        link: "https://example.invalid/fixture",
      },
      {
        type: "embeddable",
        x: 640,
        y: 40,
        width: 240,
        height: 190,
        link: "data:text/html,%3Cp%3EInline%20embed%3C%2Fp%3E",
      },
    ]);
    const generated = {
      ...frame,
      type: "iframe",
      scale: [1, 1],
      customData: {
        generationData: {
          status: "done",
          html: "<!doctype html><p>Résumé 日本語</p>",
        },
      },
    };
    const editorRoot = ReactDOM.createRoot(container);
    window.__generatedIframeTest = { editorRoot, generated, container };
    editorRoot.render(
      React.createElement(lib.Excalidraw, {
        ownerDocument: document,
        renderWebview: true,
        validateEmbeddable: true,
        onExcalidrawAPI(api) {
          window.__generatedIframeTest.api = api;
        },
        renderEmbeddable(element) {
          if (element.id === dataEmbed.id) {
            return React.createElement("iframe", {
              title: "Host inline embed",
              sandbox: "allow-scripts",
              srcDoc: "<p>Inline embed</p>",
            });
          }
          return null;
        },
        initialData: {
          elements: [generated, website, dataEmbed],
          appState: { scrollX: 0, scrollY: 0, zoom: { value: 1 } },
          scrollToContent: false,
        },
      }),
    );
  });
  try {
    const frame = page.locator(`${root} iframe.excalidraw__embeddable`);
    const content = page.frameLocator(`${root} iframe.excalidraw__embeddable`);
    const host = page.frameLocator(`${root} iframe[title="Host inline embed"]`);
    await content.getByText("Résumé 日本語").waitFor();
    await host.getByText("Inline embed").waitFor();
    assert.equal(await page.locator(`${root} webview`).count(), 1);
    assert.equal(
      await page.locator(`${root} webview`).getAttribute("src"),
      "https://example.invalid/fixture",
    );
    assert.match(await frame.getAttribute("src"), /^data:text\/html;/);
    assert.equal(await frame.getAttribute("srcdoc"), null);
    assert.equal(await frame.getAttribute("allowfullscreen"), null);
    assert.equal(await frame.getAttribute("referrerpolicy"), "no-referrer");
    assert.equal(
      await frame.getAttribute("sandbox"),
      "allow-scripts allow-forms",
    );
    assert.match(
      await content.locator("head meta[http-equiv]").getAttribute("content"),
      /form-action 'none'/,
    );
    assert.deepEqual(
      await content.locator("html").evaluate((html) => ({
        scheme: new URL(html.ownerDocument.baseURI).protocol,
        mode: html.ownerDocument.compatMode,
      })),
      { scheme: "data:", mode: "CSS1Compat" },
    );
    await page.evaluate(() => {
      const { api, generated } = window.__generatedIframeTest;
      api.updateScene({
        appState: { selectedElementIds: { [generated.id]: true } },
        captureUpdate: "NEVER",
      });
    });
    await page.locator(root).getByLabel("Full screen", { exact: true }).click();
    await page.waitForFunction(() => {
      const { api, generated } = window.__generatedIframeTest;
      return (
        document.fullscreenElement === api.getHTMLIFrameElement(generated.id)
      );
    });
    await page.evaluate(() => document.exitFullscreen());
    await frame.evaluate((node) => {
      const state = window.__generatedIframeTest;
      state.firstFrame = node;
      state.oldTop = node.getBoundingClientRect().top;
      state.api.updateScene({
        appState: { scrollY: 30 },
        captureUpdate: "NEVER",
      });
    });
    await page.waitForFunction(() => {
      const { firstFrame, oldTop } = window.__generatedIframeTest;
      return firstFrame.getBoundingClientRect().top > oldTop + 20;
    });
    assert.equal(
      await frame.evaluate(
        (node) => node === window.__generatedIframeTest.firstFrame,
      ),
      true,
    );
    await page.evaluate(() => {
      const { api, generated } = window.__generatedIframeTest;
      api.updateScene({
        elements: api.getSceneElements().map((element) =>
          element.id === generated.id
            ? {
                ...element,
                version: element.version + 1,
                customData: {
                  generationData: {
                    status: "done",
                    html: "<p>Updated preview</p>",
                  },
                },
              }
            : element,
        ),
        captureUpdate: "NEVER",
      });
    });
    await content.getByText("Updated preview").waitFor();
    assert.equal(
      await frame.evaluate(
        () => window.__generatedIframeTest.firstFrame.isConnected,
      ),
      false,
    );
    return {
      assertions: [
        "generated Unicode HTML runs in a policy-restricted data document",
        "ordinary website uses the guest and the host data embed takes precedence",
        "the editor can request fullscreen on the generated iframe element",
        "panning preserves the frame and updated HTML mounts a new one",
      ],
    };
  } finally {
    await page.evaluate(async () => {
      if (document.fullscreenElement?.closest("#generated-iframe-test")) {
        await document.exitFullscreen();
      }
      const state = window.__generatedIframeTest;
      state?.editorRoot.unmount();
      state?.container.remove();
      delete window.__generatedIframeTest;
    });
  }
}
