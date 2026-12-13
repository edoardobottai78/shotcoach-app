#!/usr/bin/env node
// Generates PWA icon PNGs using only Node.js built-ins (zlib for compression).
import { deflateSync } from 'node:zlib'
import { writeFileSync, mkdirSync } from 'node:fs'
import { join, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'

const __dirname = dirname(fileURLToPath(import.meta.url))
const PUBLIC = join(__dirname, '../public')

// ─── CRC32 ───────────────────────────────────────────────────────────────────
const CRC_TABLE = (() => {
  const t = new Uint32Array(256)
  for (let i = 0; i < 256; i++) {
    let c = i
    for (let j = 0; j < 8; j++) c = (c & 1) ? 0xEDB88320 ^ (c >>> 1) : c >>> 1
    t[i] = c
  }
  return t
})()

function crc32(buf) {
  let c = 0xFFFFFFFF
  for (const b of buf) c = CRC_TABLE[(c ^ b) & 0xFF] ^ (c >>> 8)
  return (c ^ 0xFFFFFFFF) >>> 0
}

// ─── PNG encoder ─────────────────────────────────────────────────────────────
function pngChunk(type, data) {
  const t = Buffer.from(type, 'ascii')
  const lenBuf = Buffer.allocUnsafe(4); lenBuf.writeUInt32BE(data.length)
  const crcBuf = Buffer.allocUnsafe(4); crcBuf.writeUInt32BE(crc32(Buffer.concat([t, data])))
  return Buffer.concat([lenBuf, t, data, crcBuf])
}

function encodePNG(w, h, rgb) {
  const ihdr = Buffer.allocUnsafe(13)
  ihdr.writeUInt32BE(w, 0); ihdr.writeUInt32BE(h, 4)
  ihdr[8] = 8; ihdr[9] = 2; ihdr[10] = 0; ihdr[11] = 0; ihdr[12] = 0

  // Raw scanlines: filter byte (0 = None) + RGB pixels
  const raw = Buffer.allocUnsafe(h * (1 + w * 3))
  for (let y = 0; y < h; y++) {
    raw[y * (1 + w * 3)] = 0
    for (let x = 0; x < w; x++) {
      const s = (y * w + x) * 3
      const d = y * (1 + w * 3) + 1 + x * 3
      raw[d] = rgb[s]; raw[d + 1] = rgb[s + 1]; raw[d + 2] = rgb[s + 2]
    }
  }

  return Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    pngChunk('IHDR', ihdr),
    pngChunk('IDAT', deflateSync(raw, { level: 6 })),
    pngChunk('IEND', Buffer.alloc(0)),
  ])
}

// ─── Bitmap glyphs (7×7) ─────────────────────────────────────────────────────
const GLYPHS = {
  S: [
    [0,1,1,1,1,1,0],
    [1,0,0,0,0,0,1],
    [1,0,0,0,0,0,0],
    [0,1,1,1,1,0,0],
    [0,0,0,0,0,1,0],
    [1,0,0,0,0,0,1],
    [0,1,1,1,1,1,0],
  ],
  C: [
    [0,1,1,1,1,1,0],
    [1,0,0,0,0,0,1],
    [1,0,0,0,0,0,0],
    [1,0,0,0,0,0,0],
    [1,0,0,0,0,0,0],
    [1,0,0,0,0,0,1],
    [0,1,1,1,1,1,0],
  ],
}

const BG = [46, 90, 78]       // #2E5A4E
const FG = [240, 237, 230]    // #F0EDE6

// ─── Icon generator ──────────────────────────────────────────────────────────
function generateIcon(size) {
  const pixels = new Uint8Array(size * size * 3)

  // Fill background
  for (let i = 0; i < size * size; i++) {
    pixels[i * 3] = BG[0]; pixels[i * 3 + 1] = BG[1]; pixels[i * 3 + 2] = BG[2]
  }

  // Scale each 7-row glyph to fill ~44% of icon height
  const scale = Math.max(1, Math.floor(size * 0.44 / 7))
  const charW = 7 * scale
  const charH = 7 * scale
  const gap = Math.max(scale, Math.floor(size * 0.06))

  const totalW = charW * 2 + gap
  const startX = Math.floor((size - totalW) / 2)
  const startY = Math.floor((size - charH) / 2)

  function drawGlyph(glyph, ox) {
    for (let row = 0; row < 7; row++) {
      for (let col = 0; col < 7; col++) {
        if (!glyph[row][col]) continue
        for (let sy = 0; sy < scale; sy++) {
          for (let sx = 0; sx < scale; sx++) {
            const px = ox + col * scale + sx
            const py = startY + row * scale + sy
            if (px < 0 || px >= size || py < 0 || py >= size) continue
            const idx = (py * size + px) * 3
            pixels[idx] = FG[0]; pixels[idx + 1] = FG[1]; pixels[idx + 2] = FG[2]
          }
        }
      }
    }
  }

  drawGlyph(GLYPHS.S, startX)
  drawGlyph(GLYPHS.C, startX + charW + gap)

  return encodePNG(size, size, pixels)
}

// ─── Write files ─────────────────────────────────────────────────────────────
mkdirSync(PUBLIC, { recursive: true })
writeFileSync(join(PUBLIC, 'icon-192.png'), generateIcon(192))
writeFileSync(join(PUBLIC, 'icon-512.png'), generateIcon(512))
writeFileSync(join(PUBLIC, 'apple-touch-icon.png'), generateIcon(180))
console.log('✓ PWA icons generated in public/')
