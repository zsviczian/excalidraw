import { FONT_FAMILY } from "@excalidraw/common";

import type { FontFamily } from "@excalidraw/common";

// zsviczian: the host supplies the original vault font for saved numeric ID 4.
let obsidianLocalFontMigration: { family: FontFamily } | undefined;

/** Migrates this runtime's historical local font references to the original vault file. */
export const registerObsidianLocalFontMigration = (family: FontFamily) => {
  const migration = { family };
  obsidianLocalFontMigration = migration;
  return () => {
    if (obsidianLocalFontMigration === migration) {
      obsidianLocalFontMigration = undefined;
    }
  };
};

export const migrateObsidianLocalFontFamily = (family: FontFamily): FontFamily =>
  family === FONT_FAMILY["Local Font"]
    ? obsidianLocalFontMigration?.family ?? family
    : family;
