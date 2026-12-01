/**
 * Preserve Obsidian font ownership and replaceable Local Font behavior while
 * adopting upstream worker font sets. Author: zsviczian.
 * Reference: https://github.com/zsviczian/excalidraw/pull/471
 * These checks belong here because the component registers bundled faces,
 * while the plugin owns changing Local Font faces in each document.
 */
import { vi } from "vitest";

import { FONT_FAMILY, FONT_METADATA } from "@excalidraw/common";
import { newTextElement, Scene } from "@excalidraw/element";

import { restoreAppState, restoreElements } from "../data/restore";
import { Fonts, FontUnavailableError } from "../fonts/Fonts";
import { registerObsidianLocalFontMigration } from "../fonts/obsidianLocalFontMigration";

const createFontSet = () => ({
  has: vi.fn(() => false),
  add: vi.fn(),
  check: vi.fn(() => false),
  load: vi.fn(async () => []),
});

describe("Obsidian font loading", () => {
  afterEach(() => vi.restoreAllMocks());

  it("loads into an explicitly supplied document without using the main font set", async () => {
    const fonts = createFontSet();
    const ownerDocument = document.implementation.createHTMLDocument();
    Object.defineProperty(ownerDocument, "fonts", { value: fonts });
    const mainLoad = vi.spyOn(document.fonts, "load");

    await Fonts.loadElementsFonts(
      [newTextElement({ x: 0, y: 0, text: "Popout" })],
      ownerDocument,
    );

    expect(fonts.load).toHaveBeenCalledWith(
      expect.stringContaining("Excalifont"),
      "Poput",
    );
    expect(mainLoad).not.toHaveBeenCalled();
  });

  it("keeps the public Document argument and the new FontFaceSet argument equivalent", async () => {
    const fonts = createFontSet();
    const ownerDocument = document.implementation.createHTMLDocument();
    Object.defineProperty(ownerDocument, "fonts", { value: fonts });
    const families = [FONT_FAMILY.Excalifont];
    const characters = { [FONT_FAMILY.Excalifont]: new Set("Export") };

    await Fonts.loadFontFaces(families, characters, ownerDocument);
    await Fonts.loadFontFaces(
      families,
      characters,
      fonts as unknown as FontFaceSet,
    );

    expect(fonts.load.mock.calls).toEqual([
      [expect.stringContaining("Excalifont"), "Export"],
      [expect.stringContaining("Excalifont"), "Export"],
    ]);
  });

  it("leaves Local Font registration and loading to the host", async () => {
    const registered = new Map(Fonts.registered);
    Fonts.register.call(
      { registered },
      "Local Font",
      FONT_METADATA[FONT_FAMILY.Excalifont],
      { uri: "data:font/woff2;base64,AA==" },
    );
    vi.spyOn(Fonts, "registered", "get").mockReturnValue(registered);
    const fonts = createFontSet();

    await Fonts.loadFontFaces(
      [FONT_FAMILY["Local Font"], FONT_FAMILY.Helvetica],
      {
        [FONT_FAMILY["Local Font"]]: new Set("Local"),
        [FONT_FAMILY.Helvetica]: new Set("System"),
      },
      fonts as unknown as FontFaceSet,
    );

    expect(fonts.add).toHaveBeenCalled();
    expect(
      fonts.add.mock.calls.some(([face]) => face.family === "Local Font"),
    ).toBe(false);
    expect(fonts.load).not.toHaveBeenCalled();
  });

  it("migrates saved ID 4 and its top picks without reordering customized picks", () => {
    const family = "com.example.vault:Fonts/Original.otf";
    const unregister = registerObsidianLocalFontMigration(family);
    try {
      const [text] = restoreElements(
        [newTextElement({ x: 0, y: 0, text: "Legacy", fontFamily: 4 })],
        null,
      );
      expect(text).toMatchObject({ fontFamily: family });
      expect(restoreAppState({ currentItemFontFamily: 4 }, null)).toMatchObject({
        currentItemFontFamily: family,
        fontTopPicks: [family],
      });
      expect(restoreAppState({ fontTopPicks: [6, 4] }, null).fontTopPicks)
        .toEqual([6, family]);
    } finally {
      unregister();
    }
    expect(restoreAppState({ currentItemFontFamily: 4 }, null).currentItemFontFamily).toBe(4);
  });

  it("can resolve a vault font again after it arrives from sync", async () => {
    const family = "com.example.vault:Synced.otf";
    const resolve = vi.fn()
      .mockRejectedValueOnce(new FontUnavailableError())
      .mockResolvedValueOnce({
        fontFaces: [{ uri: "data:font/otf;base64,AA==" }],
        metadata: FONT_METADATA[FONT_FAMILY.Excalifont],
      });
    const fonts = new Fonts(new Scene(), { "com.example.vault": resolve });
    const reportError = vi.spyOn(console, "error");
    expect((await fonts.registerCustomFamily(family)).status).toBe("unsupported");
    expect(fonts.shouldLoadCustomFamily(family)).toBe(true);
    expect((await fonts.registerCustomFamily(family)).status).toBe("success");
    expect(resolve).toHaveBeenCalledTimes(2);
    expect(reportError).not.toHaveBeenCalled();
  });
});
