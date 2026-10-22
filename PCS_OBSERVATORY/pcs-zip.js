/**
 * A minimal ZIP writer.
 *
 * Store-only: no compression, because the whole point is that a reader can
 * unzip what PCS handed them with whatever is already on their machine, and
 * a Lean project is a handful of small text files. No dependency is added
 * for this — a build that pulls a library to concatenate some bytes has
 * made the download harder to trust, not easier.
 *
 * Deliberately not a general-purpose archiver: it writes text files with
 * known names and nothing else.
 */

const freeze = Object.freeze;

export const ZIP_SPEC = freeze({
  id: "PCS_ZIP",
  version: "0.1-PROPOSED",
  frozen_on: null,
  spec_status: "PROPOSED",
  method: "store (no compression)",
  closure_condition: "a written archive opens with an ordinary unzip and the bytes come back unchanged",
  does_not_imply: freeze(["this is a general-purpose archiver"]),
});

/* CRC-32, table built once. */
const CRC_TABLE = (() => {
  const t = new Uint32Array(256);
  for (let n = 0; n < 256; n += 1) {
    let c = n;
    for (let k = 0; k < 8; k += 1) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    t[n] = c >>> 0;
  }
  return t;
})();

export function crc32(bytes) {
  let c = 0xffffffff;
  for (let i = 0; i < bytes.length; i += 1) c = CRC_TABLE[(c ^ bytes[i]) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

const utf8 = (s) => new TextEncoder().encode(s);

/** DOS time/date, which is what the format wants. */
function dosStamp(date) {
  const d = date instanceof Date ? date : new Date(date);
  const time = ((d.getHours() & 31) << 11) | ((d.getMinutes() & 63) << 5) | ((d.getSeconds() / 2) & 31);
  const day = (((d.getFullYear() - 1980) & 127) << 9) | (((d.getMonth() + 1) & 15) << 5) | (d.getDate() & 31);
  return { time, day };
}

/**
 * Write the archive.
 *
 * `files` is `{ path: text }`. Paths use forward slashes, as the format
 * requires, and nothing is invented: a path is written exactly as given.
 */
export function writeZip(files, { date = new Date("2026-10-20T00:00:00Z") } = {}) {
  const entries = Object.entries(files);
  if (entries.length === 0) throw new TypeError("an archive with no files is not a download");

  const { time, day } = dosStamp(date);
  const locals = [];
  const central = [];
  let offset = 0;

  for (const [path, text] of entries) {
    if (typeof path !== "string" || path === "" || path.startsWith("/") || path.includes("..")) {
      throw new TypeError(`${path} is not a path this writer will emit`);
    }
    const name = utf8(path);
    const data = utf8(typeof text === "string" ? text : String(text));
    const sum = crc32(data);

    const local = new Uint8Array(30 + name.length + data.length);
    const lv = new DataView(local.buffer);
    lv.setUint32(0, 0x04034b50, true);     // local file header
    lv.setUint16(4, 20, true);             // version needed
    lv.setUint16(6, 0x0800, true);         // UTF-8 names
    lv.setUint16(8, 0, true);              // stored
    lv.setUint16(10, time, true);
    lv.setUint16(12, day, true);
    lv.setUint32(14, sum, true);
    lv.setUint32(18, data.length, true);
    lv.setUint32(22, data.length, true);
    lv.setUint16(26, name.length, true);
    lv.setUint16(28, 0, true);
    local.set(name, 30);
    local.set(data, 30 + name.length);
    locals.push(local);

    const cen = new Uint8Array(46 + name.length);
    const cv = new DataView(cen.buffer);
    cv.setUint32(0, 0x02014b50, true);     // central directory header
    cv.setUint16(4, 20, true);
    cv.setUint16(6, 20, true);
    cv.setUint16(8, 0x0800, true);
    cv.setUint16(10, 0, true);
    cv.setUint16(12, time, true);
    cv.setUint16(14, day, true);
    cv.setUint32(16, sum, true);
    cv.setUint32(20, data.length, true);
    cv.setUint32(24, data.length, true);
    cv.setUint16(28, name.length, true);
    cv.setUint32(42, offset, true);
    cen.set(name, 46);
    central.push(cen);

    offset += local.length;
  }

  const centralSize = central.reduce((n, c) => n + c.length, 0);
  const end = new Uint8Array(22);
  const ev = new DataView(end.buffer);
  ev.setUint32(0, 0x06054b50, true);       // end of central directory
  ev.setUint16(8, entries.length, true);
  ev.setUint16(10, entries.length, true);
  ev.setUint32(12, centralSize, true);
  ev.setUint32(16, offset, true);

  const total = offset + centralSize + 22;
  const out = new Uint8Array(total);
  let at = 0;
  for (const b of [...locals, ...central, end]) { out.set(b, at); at += b.length; }
  return out;
}

/** What the archive contains, for a reader who wants to check before unzipping. */
export function zipManifest(files) {
  return freeze(Object.entries(files).map(([path, text]) => freeze({
    path,
    bytes: utf8(String(text)).length,
    crc32: crc32(utf8(String(text))).toString(16).padStart(8, "0"),
  })));
}
