// Draws the site icon (a balding man with glasses and a long beard) and writes:
//   favicon.ico           16, 32 and 48 px (browser tabs, bookmarks)
//   favicon.svg           crisp at any size (modern browsers prefer it)
//   apple-touch-icon.png  180 px on teal (phone home screens)
//
// Edit the pixel grids below, then run:  node scripts/make-favicon.mjs
// No dependencies (Node 22+ for zlib.crc32).
import { writeFileSync } from 'node:fs';
import { deflateSync, crc32 } from 'node:zlib';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

// One character per pixel. '.' is transparent.
const PALETTE = {
  K: '#1a1a1a', // outline, brows, mouth
  S: '#f2c08c', // skin
  s: '#d9965f', // skin shadow
  W: '#fff1dc', // shine on the bald spot
  H: '#7a5a3a', // hair at the sides
  B: '#6b4a2b', // beard
  b: '#9a7448', // beard highlights
  G: '#1a1a1a', // glasses frames
  L: '#bfe3ff', // glasses lenses
};

const FACE_32 = [
  '................................',
  '............KKKKKKKK............',
  '..........KKSSSSSSSSKK..........',
  '.........KSSSWWSSSSSSSK.........',
  '........KSSSWWSSSSSSSSSK........',
  '........KSSWSSSSSSSSSSSK........',
  '.......KHSSSSSSSSSSSSSSHK.......',
  '.......KHHSSSSSSSSSSSSHHK.......',
  '.......KHHSKKKSSSSKKKSHHK.......',
  '.......KGGGGGGGSSGGGGGGGK.......',
  '.......KHHGLKLGGGGLKLGHHK.......',
  '.......KHHGLLLGSSGLLLGHHK.......',
  '.......KHHSGGGSSSSGGGSHHK.......',
  '.......KHHSSSSSssSSSSSHHK.......',
  '.......KBBSSSSSssSSSSSBBK.......',
  '.......KBBBSSSSSSSSSSBBBK.......',
  '.......KBBBBBBBBBBBBBBBBK.......',
  '.......KBBBBBKKKKKKBBBBBK.......',
  '.......KBBBBBBBBBBBBBBBBK.......',
  '.......KBBbBBBBBBBBBbBBBK.......',
  '........KBBBBBBbBBBBBBK.........',
  '........KBBBbBBBBBBbBBK.........',
  '.........KBBBBBBbBBBBK..........',
  '.........KBBbBBBBBbBBK..........',
  '..........KBBBBbBBBBK...........',
  '..........KBBbBBBbBBK...........',
  '...........KBBBbBBBK............',
  '............KBBbBBK.............',
  '.............KBBBK..............',
  '..............KBK...............',
  '...............K................',
  '................................',
];

// A separate, simplified drawing for the tiny 16 px size.
const FACE_16 = [
  '................',
  '.....KKKKKK.....',
  '....KSWSSSSK....',
  '...KSWSSSSSSK...',
  '...KHSSSSSSHK...',
  '...KHGGSSGGHK...',
  '...KGLLGGLLGK...',
  '...KHGGSSGGHK...',
  '...KBSSssSSBK...',
  '...KBBBBBBBBK...',
  '...KBBKKKKBBK...',
  '...KBBbBBbBBK...',
  '....KBBBbBBK....',
  '.....KBbBBK.....',
  '......KBBK......',
  '.......KK.......',
];

for (const [name, grid] of [['FACE_32', FACE_32], ['FACE_16', FACE_16]]) {
  grid.forEach((row, i) => {
    if (row.length !== grid.length) throw new Error(`${name} row ${i} is ${row.length} wide, expected ${grid.length}`);
    for (const ch of row) if (ch !== '.' && !PALETTE[ch]) throw new Error(`${name} row ${i}: unknown colour '${ch}'`);
  });
}

// ---------- raster helpers ----------

function hex(color) {
  const n = parseInt(color.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

// Scales a grid up by a whole number (nearest neighbour) onto a canvas of `size`,
// centred, over an optional background colour. Returns RGBA bytes.
function rasterize(grid, size, scale, background) {
  const px = new Uint8Array(size * size * 4);
  const bg = background ? [...hex(background), 255] : [0, 0, 0, 0];
  for (let i = 0; i < size * size; i++) px.set(bg, i * 4);
  const offset = Math.floor((size - grid.length * scale) / 2);
  grid.forEach((row, y) => {
    [...row].forEach((ch, x) => {
      if (ch === '.') return;
      const rgba = [...hex(PALETTE[ch]), 255];
      for (let dy = 0; dy < scale; dy++) {
        for (let dx = 0; dx < scale; dx++) {
          const i = ((offset + y * scale + dy) * size + offset + x * scale + dx) * 4;
          px.set(rgba, i);
        }
      }
    });
  });
  return px;
}

function png(size, rgba) {
  const chunk = (type, data) => {
    const len = Buffer.alloc(4);
    len.writeUInt32BE(data.length);
    const body = Buffer.concat([Buffer.from(type, 'ascii'), data]);
    const crc = Buffer.alloc(4);
    crc.writeUInt32BE(crc32(body));
    return Buffer.concat([len, body, crc]);
  };
  const header = Buffer.alloc(13);
  header.writeUInt32BE(size, 0);
  header.writeUInt32BE(size, 4);
  header[8] = 8;  // bit depth
  header[9] = 6;  // RGBA
  const raw = Buffer.alloc(size * (size * 4 + 1));
  for (let y = 0; y < size; y++) {
    raw[y * (size * 4 + 1)] = 0; // no filter
    Buffer.from(rgba.buffer, y * size * 4, size * 4).copy(raw, y * (size * 4 + 1) + 1);
  }
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk('IHDR', header),
    chunk('IDAT', deflateSync(raw)),
    chunk('IEND', Buffer.alloc(0)),
  ]);
}

// An .ico file holding PNG images (supported by every current browser).
function ico(images) {
  const head = Buffer.alloc(6 + images.length * 16);
  head.writeUInt16LE(0, 0);
  head.writeUInt16LE(1, 2);
  head.writeUInt16LE(images.length, 4);
  let offset = head.length;
  images.forEach(({ size, data }, i) => {
    const e = 6 + i * 16;
    head[e] = size >= 256 ? 0 : size;
    head[e + 1] = size >= 256 ? 0 : size;
    head.writeUInt16LE(1, e + 4);   // colour planes
    head.writeUInt16LE(32, e + 6);  // bits per pixel
    head.writeUInt32LE(data.length, e + 8);
    head.writeUInt32LE(offset, e + 12);
    offset += data.length;
  });
  return Buffer.concat([head, ...images.map((img) => img.data)]);
}

function svg(grid) {
  const paths = Object.entries(PALETTE).map(([ch, fill]) => {
    let d = '';
    grid.forEach((row, y) => {
      for (let x = 0; x < row.length; ) {
        if (row[x] !== ch) { x++; continue; }
        let w = 0;
        while (row[x + w] === ch) w++;
        d += `M${x} ${y}h${w}v1h-${w}z`;
        x += w;
      }
    });
    return d ? `<path fill="${fill}" d="${d}"/>` : '';
  }).join('');
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${grid.length} ${grid.length}" shape-rendering="crispEdges">${paths}</svg>\n`;
}

// ---------- write the files ----------

const sizes = [
  { size: 16, data: png(16, rasterize(FACE_16, 16, 1)) },
  { size: 32, data: png(32, rasterize(FACE_32, 32, 1)) },
  { size: 48, data: png(48, rasterize(FACE_16, 48, 3)) },
];
writeFileSync(path.join(root, 'favicon.ico'), ico(sizes));
writeFileSync(path.join(root, 'favicon.svg'), svg(FACE_32));
writeFileSync(path.join(root, 'apple-touch-icon.png'), png(180, rasterize(FACE_32, 180, 5, '#008080')));
console.log('Wrote favicon.ico, favicon.svg and apple-touch-icon.png');
