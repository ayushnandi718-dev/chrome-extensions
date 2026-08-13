/* Render the WebDNA icon (from public/source-icon.svg) into PNG sizes.
 * Removes the baked-in white background, recolors the glyph so it is
 * visible on dark toolbars, and composites it onto a dark rounded tile. */
import sharp from 'sharp';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';

const root = resolve(import.meta.dirname, '..');
const src = resolve(root, 'public/source-icon.svg');
const outDir = resolve(root, 'public/icons');

const SIZES = [16, 32, 48, 128];
const TILE = 1024;
const GLYPH = { r: 234, g: 236, b: 244, alpha: 255 };
const TILE_BG = { r: 14, g: 14, b: 18, a: 255 };
const TILE_BORDER = { r: 29, g: 29, b: 38, a: 255 };

mkdirSync(outDir, { recursive: true });

async function main() {
  let svg = readFileSync(src, 'utf8');

  // Remove the baked-in white background path (first <path> element).
  const firstPath = svg.indexOf('<path');
  const afterPath = svg.indexOf('/>', firstPath);
  if (firstPath !== -1 && afterPath !== -1) {
    svg = svg.slice(0, firstPath) + svg.slice(afterPath + 2);
  }

  // 1. Rasterize the glyph on transparent background, fit into square.
  const glyphRaw = await sharp(Buffer.from(svg))
    .resize(TILE, TILE, { fit: 'contain', background: { r: 0, g: 0, b: 0, alpha: 0 } })
    .png()
    .toBuffer();

  // 2. Recolor: use glyph alpha as a mask over a solid light color.
  const mask = await sharp(glyphRaw).extractChannel(3).png().toBuffer();
  const solid = await sharp({
    create: { width: TILE, height: TILE, channels: 4, background: GLYPH }
  }).png().toBuffer();
  const glyph = await sharp(solid).composite([{ input: mask, blend: 'dest-in' }]).png().toBuffer();

  // 3. Dark rounded tile background.
  const tileSvg = `<svg width="${TILE}" height="${TILE}" viewBox="0 0 ${TILE} ${TILE}" xmlns="http://www.w3.org/2000/svg">
    <rect x="44" y="44" width="${TILE - 88}" height="${TILE - 88}" rx="${Math.round(TILE * 0.21)}"
      fill="rgb(${TILE_BG.r},${TILE_BG.g},${TILE_BG.b})" stroke="rgb(${TILE_BORDER.r},${TILE_BORDER.g},${TILE_BORDER.b})" stroke-width="14"/>
  </svg>`;
  const tile = await sharp(Buffer.from(tileSvg)).png().toBuffer();

  const composed = await sharp(tile).composite([{ input: glyph, gravity: 'center' }]).png().toBuffer();

  for (const size of SIZES) {
    const file = resolve(outDir, `icon-${size}.png`);
    await sharp(composed).resize(size, size, { kernel: 'lanczos3' }).png().toFile(file);
    console.log(`Generated ${file}`);
  }

  writeFileSync(resolve(root, 'public/icon-master-1024.png'), composed);
  console.log('Generated master 1024px preview');
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
