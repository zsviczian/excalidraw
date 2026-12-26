/**
 * zsviczian -- keep the exact offline font-subsetting binaries in a smaller IIFE.
 * Author: zsviczian. References: dev-docs/Obsidian/runtime-compaction.md.
 * The generated upstream modules encode raw WASM as Base64. Compressing binary
 * first improves the host's final DEFLATE payload too. Only the production
 * Obsidian builder applies this transform; ESM, development sources and the
 * generated WASM source files stay unchanged. Pako is already used by the
 * component's PNG metadata path, so this adds no runtime dependency.
 */
const { execFileSync } = require("node:child_process");
const { isAbsolute } = require("node:path");
const { gunzipSync } = require("node:zlib");

const { path7z, path7zzs } = require("7zip-bin-full");
const ts = require("typescript");

/** Pin the encoder and omit the timestamp, file name and build OS from gzip. */
function compressBinary(binary) {
  const encoder = process.platform === "linux" ? path7zzs : path7z;
  if (!isAbsolute(encoder)) {
    throw new Error("Unset USE_SYSTEM_7Z to use the pinned build compressor");
  }
  const gzip = execFileSync(
    encoder,
    ["a", "-an", "-tgzip", "-si", "-so", "-mx=9", "-mtm=off"],
    { input: binary, maxBuffer: binary.length * 2 + 65536, windowsHide: true },
  );
  // Flags must be zero before changing the OS byte (no header checksum).
  if (gzip.readUInt32BE(0) !== 0x1f8b0800 || gzip.readUInt32LE(4) !== 0) {
    throw new Error("Unexpected font WASM gzip header");
  }
  gzip[9] = 255;
  if (!gunzipSync(gzip).equals(binary)) {
    throw new Error("Font WASM gzip verification failed");
  }
  return gzip.toString("base64");
}

/** Encode an existing generated module without changing a single WASM byte. */
function compressWasmModule(source, filename) {
  const tree = ts.createSourceFile(
    filename,
    source,
    ts.ScriptTarget.Latest,
    true,
  );
  const exports = tree.statements.filter(ts.isExportAssignment);
  const expression = exports.length === 1 && exports[0].expression;
  if (
    !expression ||
    !ts.isCallExpression(expression) ||
    expression.expression.getText(tree) !== "__toBinary" ||
    expression.arguments.length !== 1 ||
    !ts.isNoSubstitutionTemplateLiteral(expression.arguments[0])
  ) {
    throw new Error(
      `Review changed font WASM module before packaging: ${filename}`,
    );
  }
  const encoded = expression.arguments[0].text.replace(/\s/g, "");
  const binary = Buffer.from(encoded, "base64");
  if (binary.toString("base64") !== encoded || !WebAssembly.validate(binary)) {
    throw new Error(`Invalid generated font WASM module: ${filename}`);
  }
  const compressed = compressBinary(binary);
  return [
    'import { inflate } from "pako";',
    `export default inflate(Uint8Array.from(atob(${JSON.stringify(
      compressed,
    )}), character => character.charCodeAt(0)));`,
  ].join("\n");
}

module.exports = { compressWasmModule };
