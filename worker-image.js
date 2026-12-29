// A PICTURE UPLOADED BY A PLAYER IS DECODED AND WRITTEN AGAIN BY THE SERVER, never stored as it arrived: what the page did to it (crop, resize, clean) is not trusted. Only PNG is accepted — the page converts whatever file
// the player chose — because it is the one format the Worker can decode by itself, with no library and no outside service. The new file holds the pixels and nothing else: no text, profile, date or place (metadata), nothing
// after the end of the image. Refused: any other format (SVG included), animations (APNG), interlaced or unusual PNGs, wrong checksums, data that does not give exactly the announced pixels, measures out of range.
const SIGNATURE = [137, 80, 78, 71, 13, 10, 26, 10];
const CRC = Array.from({ length: 256 }, (_, n) => { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; return c >>> 0; });
const crc = bytes => { let c = 0xffffffff; for (const x of bytes) c = CRC[(c ^ x) & 255] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; };
const u32 = (b, i) => ((b[i] << 24 | b[i + 1] << 16 | b[i + 2] << 8 | b[i + 3]) >>> 0);
const CHANNELS = { 0: 1, 2: 3, 3: 1, 4: 2, 6: 4 };
export class PictureError extends Error {}
const refuse = why => { throw new PictureError(why); };

// Reads a stream up to `max` bytes: a small file that would unpack into an enormous one is stopped, not unpacked.
async function through(bytes, transform, max) {
  const writer = transform.writable.getWriter(); writer.write(bytes).catch(() => {}); writer.close().catch(() => {});
  const reader = transform.readable.getReader(), parts = []; let size = 0;
  for (;;) { const { done, value } = await reader.read(); if (done) break; size += value.length; if (size > max) { reader.cancel().catch(() => {}); refuse('troppi-dati'); } parts.push(value); }
  const out = new Uint8Array(size); let at = 0; for (const part of parts) { out.set(part, at); at += part.length; }
  return out;
}

function chunks(b) {
  if (b.length < 57 || !SIGNATURE.every((x, i) => b[i] === x)) refuse('non-png');
  const list = [];
  for (let at = 8; ;) {
    if (at + 12 > b.length) refuse('troncata');
    const size = u32(b, at), end = at + 12 + size; if (size > b.length || end > b.length) refuse('troncata');
    const type = String.fromCharCode(b[at + 4], b[at + 5], b[at + 6], b[at + 7]);
    if (u32(b, end - 4) !== crc(b.subarray(at + 4, end - 4))) refuse('checksum');
    list.push({ type, data: b.subarray(at + 8, end - 4) }); at = end;
    if (type === 'IEND') { if (at !== b.length) refuse('dati-dopo-la-fine'); return list; }
  }
}
const paeth = (a, b, c) => { const p = a + b - c, pa = Math.abs(p - a), pb = Math.abs(p - b), pc = Math.abs(p - c); return pa <= pb && pa <= pc ? a : pb <= pc ? b : c; };

export async function decodePng(bytes, { min = 1, side = 512 } = {}) {
  const list = chunks(bytes), head = list[0];
  if (head.type !== 'IHDR' || head.data.length !== 13) refuse('intestazione');
  const w = u32(head.data, 0), h = u32(head.data, 4), depth = head.data[8], color = head.data[9];
  if (!w || !h || Math.min(w, h) < min || Math.max(w, h) > side) refuse('misure');
  if (depth !== 8 || !(color in CHANNELS) || head.data[10] || head.data[11] || head.data[12]) refuse('tipo');
  if (list.some(item => ['acTL', 'fcTL', 'fdAT'].includes(item.type))) refuse('animata');
  // a critical chunk (capital first letter) that is not one of these is a picture we do not understand
  if (list.slice(1).some(item => item.type[0] === item.type[0].toUpperCase() && !['PLTE', 'IDAT', 'IEND'].includes(item.type))) refuse('blocco-ignoto');
  const palette = list.find(item => item.type === 'PLTE')?.data ?? null, alpha = list.find(item => item.type === 'tRNS')?.data ?? null;
  if (color === 3 && (!palette || palette.length % 3 || palette.length > 768)) refuse('tavolozza');
  const data = list.filter(item => item.type === 'IDAT'); if (!data.length) refuse('vuota');
  const packed = new Uint8Array(data.reduce((sum, item) => sum + item.data.length, 0)); let at = 0; for (const item of data) { packed.set(item.data, at); at += item.data.length; }
  const n = CHANNELS[color], stride = w * n, expected = h * (stride + 1);
  let raw; try { raw = await through(packed, new DecompressionStream('deflate'), expected); } catch { refuse('compressione'); }
  if (raw.length !== expected) refuse('pixel-mancanti');
  const lines = new Uint8Array(h * stride);
  for (let y = 0; y < h; y++) {
    const filter = raw[y * (stride + 1)]; if (filter > 4) refuse('filtro');
    for (let x = 0; x < stride; x++) {
      const i = y * stride + x, v = raw[y * (stride + 1) + 1 + x], a = x >= n ? lines[i - n] : 0, b = y ? lines[i - stride] : 0, c = y && x >= n ? lines[i - stride - n] : 0;
      lines[i] = v + (filter === 0 ? 0 : filter === 1 ? a : filter === 2 ? b : filter === 3 ? (a + b) >> 1 : paeth(a, b, c));
    }
  }
  const rgba = new Uint8Array(w * h * 4);
  // the one colour a picture without an alpha channel declares transparent
  const clear = alpha && color === 0 && alpha.length === 2 ? [alpha[1]] : alpha && color === 2 && alpha.length === 6 ? [alpha[1], alpha[3], alpha[5]] : null;
  for (let p = 0; p < w * h; p++) {
    const s = p * n, d = p * 4; let r, g, b, a = 255;
    if (color === 6) [r, g, b, a] = lines.subarray(s, s + 4);
    else if (color === 2) { [r, g, b] = lines.subarray(s, s + 3); if (clear && r === clear[0] && g === clear[1] && b === clear[2]) a = 0; }
    else if (color === 4) { r = g = b = lines[s]; a = lines[s + 1]; }
    else if (color === 0) { r = g = b = lines[s]; if (clear && r === clear[0]) a = 0; }
    else { const k = lines[s]; if (k * 3 >= palette.length) refuse('tavolozza'); [r, g, b] = palette.subarray(k * 3, k * 3 + 3); a = alpha?.[k] ?? 255; }
    rgba[d] = r; rgba[d + 1] = g; rgba[d + 2] = b; rgba[d + 3] = a;
  }
  return { width: w, height: h, rgba };
}

export async function encodePng({ width: w, height: h, rgba }) {
  let opaque = true; for (let i = 3; i < rgba.length; i += 4) if (rgba[i] !== 255) { opaque = false; break; }
  const n = opaque ? 3 : 4, stride = w * n, lines = opaque ? new Uint8Array(h * stride) : rgba;
  if (opaque) for (let p = 0, d = 0; p < w * h; p++) { lines[d++] = rgba[p * 4]; lines[d++] = rgba[p * 4 + 1]; lines[d++] = rgba[p * 4 + 2]; }
  const raw = new Uint8Array(h * (stride + 1)), trial = new Uint8Array(stride);
  for (let y = 0; y < h; y++) {
    let best = Infinity;
    for (let filter = 0; filter <= 4; filter++) {
      let score = 0;
      for (let x = 0; x < stride; x++) {
        const i = y * stride + x, a = x >= n ? lines[i - n] : 0, b = y ? lines[i - stride] : 0, c = y && x >= n ? lines[i - stride - n] : 0;
        trial[x] = lines[i] - (filter === 0 ? 0 : filter === 1 ? a : filter === 2 ? b : filter === 3 ? (a + b) >> 1 : paeth(a, b, c));
        score += trial[x] < 128 ? trial[x] : 256 - trial[x];
      }
      if (score < best) { best = score; raw[y * (stride + 1)] = filter; raw.set(trial, y * (stride + 1) + 1); }
    }
  }
  const chunk = (type, data) => {
    const out = new Uint8Array(12 + data.length), view = new DataView(out.buffer); view.setUint32(0, data.length); for (let i = 0; i < 4; i++) out[4 + i] = type.charCodeAt(i); out.set(data, 8); view.setUint32(8 + data.length, crc(out.subarray(4, 8 + data.length)));
    return out;
  };
  const head = new Uint8Array(13), view = new DataView(head.buffer); view.setUint32(0, w); view.setUint32(4, h); head[8] = 8; head[9] = opaque ? 2 : 6;
  const parts = [new Uint8Array(SIGNATURE), chunk('IHDR', head), chunk('IDAT', await through(raw, new CompressionStream('deflate'), raw.length + 4096)), chunk('IEND', new Uint8Array(0))];
  const out = new Uint8Array(parts.reduce((sum, part) => sum + part.length, 0)); let at = 0; for (const part of parts) { out.set(part, at); at += part.length; }
  return out;
}
// What the server keeps of an uploaded picture: its own new writing of the pixels, or null.
export async function cleanPicture(bytes, limits) {
  try { const image = await decodePng(bytes, limits), out = await encodePng(image); return { bytes: out, width: image.width, height: image.height, mime: 'image/png' }; }
  catch (error) { if (error instanceof PictureError) return { refused: error.message }; throw error; }
}
export const base64Of = bytes => { let text = ''; for (let i = 0; i < bytes.length; i += 8192) text += String.fromCharCode(...bytes.subarray(i, i + 8192)); return btoa(text); };
