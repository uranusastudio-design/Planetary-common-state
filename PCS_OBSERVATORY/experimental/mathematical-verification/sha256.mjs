/** SHA-256, one implementation for Node and for the browser.
 *
 * G-REL-01. The evidence contract hashed with `node:crypto`, which no browser
 * can load, so from U4 onward the public page never ran. The two obvious
 * repairs were both refused:
 *
 * - `crypto.subtle.digest` returns a Promise. `contentDigest` is called
 *   synchronously inside frozen object literals and inside `eligibility`, so
 *   using it would have made the whole U4 interface asynchronous. It is also
 *   absent on pages not served from a secure context.
 * - `node:crypto` in Node and something else in the browser would leave two
 *   code paths that are only assumed to agree.
 *
 * So there is one synchronous implementation (FIPS 180-4) with no imports, and
 * the same bytes run in both places. `node:crypto` is still used, by the tests,
 * as an independent oracle this file has to agree with.
 *
 * What is accepted matches `createHash('sha256').update(...)`: a string, hashed
 * as UTF-8 with lone surrogates replaced by U+FFFD, or a view over bytes.
 * Anything else throws. It is never coerced: a hash of "[object Object]" would
 * be a hash of nothing anyone meant.
 */
const K = Uint32Array.of(
  0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5,
  0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174,
  0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
  0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967,
  0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85,
  0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
  0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3,
  0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2,
);
const encoder = new TextEncoder();

function toBytes(data) {
  if (typeof data === 'string') return encoder.encode(data);
  if (ArrayBuffer.isView(data)) return new Uint8Array(data.buffer, data.byteOffset, data.byteLength);
  const error = new TypeError(`sha256Hex takes a string or a view over bytes; received ${data === null ? 'null' : typeof data}.`);
  error.code = 'ERR_INVALID_ARG_TYPE';
  throw error;
}

const rotr = (x, n) => (x >>> n) | (x << (32 - n));

function compress(h, w, view, offset) {
  for (let i = 0; i < 16; i += 1) w[i] = view.getUint32(offset + i * 4);
  for (let i = 16; i < 64; i += 1) {
    const a = w[i - 15];
    const b = w[i - 2];
    w[i] = w[i - 16] + (rotr(a, 7) ^ rotr(a, 18) ^ (a >>> 3)) + w[i - 7] + (rotr(b, 17) ^ rotr(b, 19) ^ (b >>> 10));
  }
  let [a, b, c, d, e, f, g, x] = h;
  for (let i = 0; i < 64; i += 1) {
    const t1 = (x + (rotr(e, 6) ^ rotr(e, 11) ^ rotr(e, 25)) + ((e & f) ^ (~e & g)) + K[i] + w[i]) | 0;
    const t2 = ((rotr(a, 2) ^ rotr(a, 13) ^ rotr(a, 22)) + ((a & b) ^ (a & c) ^ (b & c))) | 0;
    x = g; g = f; f = e; e = (d + t1) | 0;
    d = c; c = b; b = a; a = (t1 + t2) | 0;
  }
  h[0] += a; h[1] += b; h[2] += c; h[3] += d; h[4] += e; h[5] += f; h[6] += g; h[7] += x;
}

/** Lower-case hex SHA-256 of a string (as UTF-8) or of a view over bytes. */
export function sha256Hex(data) {
  const bytes = toBytes(data);
  const total = bytes.length;
  const whole = total - (total % 64);
  const h = Uint32Array.of(0x6a09e667, 0xbb67ae85, 0x3c6ef372, 0xa54ff53a, 0x510e527f, 0x9b05688c, 0x1f83d9ab, 0x5be0cd19);
  const w = new Uint32Array(64);

  const body = new DataView(bytes.buffer, bytes.byteOffset, total);
  for (let offset = 0; offset < whole; offset += 64) compress(h, w, body, offset);

  // The remainder, a single 1 bit, zeros, and the length in bits as 64 bits.
  const tail = new Uint8Array(total - whole < 56 ? 64 : 128);
  tail.set(bytes.subarray(whole));
  tail[total - whole] = 0x80;
  const end = new DataView(tail.buffer);
  end.setUint32(tail.length - 8, Math.floor(total / 0x20000000));
  end.setUint32(tail.length - 4, (total << 3) >>> 0);
  for (let offset = 0; offset < tail.length; offset += 64) compress(h, w, end, offset);

  return [...h].map((word) => word.toString(16).padStart(8, '0')).join('');
}
