/**
 * zsviczian -- pack the generated Xiaolai subset descriptors in the Obsidian
 * production IIFE. Keep the upstream module and all lazy font URLs intact.
 * Author: zsviczian. See dev-docs/Obsidian/runtime-compaction.md.
 */

/** Use five bits per character plus a continuation bit, all safe in JS strings. */
function encodeInteger(value) {
  let result = "";
  do {
    const digit = value & 31;
    value >>>= 5;
    result += String.fromCharCode(48 + digit + (value ? 32 : 0));
  } while (value);
  return result;
}

/** Store the gap to the next range and, only for spans, its length. */
function packRange(range) {
  let previous = 0;
  return range
    .split(",")
    .map((part) => {
      const [start, end] = part
        .slice(2)
        .split("-")
        .map((n) => parseInt(n, 16));
      if (start < previous || end < start || (end ?? start) > 0x10ffff) {
        throw new Error(`Invalid Xiaolai segment: ${part}`);
      }
      const gap = start - previous;
      previous = end ?? start;
      return end === undefined
        ? encodeInteger(gap * 2)
        : encodeInteger(gap * 2 + 1) + encodeInteger(end - start);
    })
    .join("");
}

/** Embedded in the production artifact. Recreate exact CSS unicode-range text. */
function unpackRange(packed) {
  let i = 0;
  const read = () => {
    let value = 0;
    let shift = 0;
    let digit;
    do {
      digit = packed.charCodeAt(i++) - 48;
      value |= (digit & 31) << shift;
      shift += 5;
    } while (digit & 32);
    return value;
  };
  const ranges = [];
  let previous = 0;
  while (i < packed.length) {
    const gap = read();
    previous += gap >>> 1;
    let text = `U+${previous.toString(16)}`;
    if (gap & 1) {
      previous += read();
      text += `-${previous.toString(16)}`;
    }
    ranges.push(text);
  }
  return ranges.join(",");
}

/** Fail the build on a changed generated format or any lossy transformation. */
function packXiaolaiRanges(source) {
  let count = 0;
  const result = source.replace(/unicodeRange:\s*"([^"]+)"/g, (_, range) => {
    const packed = packRange(range);
    if (unpackRange(packed) !== range) {
      throw new Error(`Cannot round-trip Xiaolai range: ${range}`);
    }
    count++;
    return `unicodeRange: unpackRange(${JSON.stringify(packed)})`;
  });
  if (!count || count !== source.match(/\bunicodeRange\b/g)?.length) {
    throw new Error("Unexpected Xiaolai descriptor format");
  }
  return `${unpackRange.toString()}\n${result}`;
}

module.exports = { packXiaolaiRanges };
