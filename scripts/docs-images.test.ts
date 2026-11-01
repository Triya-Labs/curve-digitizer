import { readdirSync, readFileSync, statSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

// The screenshots of the /docs pages (docs/content/images, made by `pnpm docs:screenshots`). The app sizes each
// picture from images.json before it loads, so the sizes there must be the files' own; and every picture is
// precached for offline use, so they stay small.

const IMAGES = new URL('../docs/content/images/', import.meta.url);
const files = readdirSync(IMAGES).filter((f) => f.endsWith('.webp'));
const manifest = JSON.parse(readFileSync(new URL('images.json', IMAGES), 'utf8')) as Record<
  string,
  { width: number; height: number }
>;

/** Width and height from a WebP file's header (lossy VP8, lossless VP8L or extended VP8X). */
export function webpSize(bytes: Buffer): { width: number; height: number } {
  if (bytes.toString('ascii', 0, 4) !== 'RIFF' || bytes.toString('ascii', 8, 12) !== 'WEBP') {
    throw new Error('not a WebP file');
  }
  const chunk = bytes.toString('ascii', 12, 16);
  if (chunk === 'VP8X') return { width: bytes.readUIntLE(24, 3) + 1, height: bytes.readUIntLE(27, 3) + 1 };
  if (chunk === 'VP8L') {
    const bits = bytes.readUInt32LE(21);
    return { width: (bits & 0x3fff) + 1, height: ((bits >> 14) & 0x3fff) + 1 };
  }
  if (chunk !== 'VP8 ') throw new Error(`unknown WebP chunk ${chunk}`);
  return { width: bytes.readUInt16LE(26) & 0x3fff, height: bytes.readUInt16LE(28) & 0x3fff };
}

describe('docs screenshots', () => {
  it('lists every picture in images.json with the size its file has', () => {
    expect(files.length).toBeGreaterThan(0);
    expect(Object.keys(manifest).sort()).toEqual([...files].sort());
    for (const file of files) {
      expect(manifest[file], file).toEqual(webpSize(readFileSync(new URL(file, IMAGES))));
    }
  });

  it('keeps the pictures small: each under 100 kB, all under 700 kB', () => {
    const sizes = files.map((file) => statSync(new URL(file, IMAGES)).size);
    for (const [i, size] of sizes.entries()) expect(size, files[i]).toBeLessThan(100_000);
    expect(sizes.reduce((a, b) => a + b, 0)).toBeLessThan(700_000);
  });
});

describe('webpSize', () => {
  it('reads the size of lossy, lossless and extended WebP headers', () => {
    const header = (chunk: string, body: number[]) =>
      Buffer.concat([
        Buffer.from('RIFF\0\0\0\0WEBP'),
        Buffer.from(chunk),
        Buffer.alloc(4),
        Buffer.from(body),
      ]);
    // VP8: frame tag (3 bytes) and start code (3 bytes), then 14-bit width and height.
    expect(webpSize(header('VP8 ', [0, 0, 0, 0x9d, 0x01, 0x2a, 0x56, 0x05, 0x00, 0x03]))).toEqual({
      width: 1366,
      height: 768,
    });
    // VP8L: signature 0x2f, then width − 1 and height − 1 in 14 bits each.
    const bits = (1366 - 1) | ((768 - 1) << 14);
    const vp8l = Buffer.alloc(4);
    vp8l.writeUInt32LE(bits);
    expect(webpSize(header('VP8L', [0x2f, ...vp8l]))).toEqual({ width: 1366, height: 768 });
    // VP8X: flags (4 bytes), then canvas width − 1 and height − 1 in 24 bits each.
    expect(webpSize(header('VP8X', [0, 0, 0, 0, 0x55, 0x05, 0x00, 0xff, 0x02, 0x00]))).toEqual({
      width: 1366,
      height: 768,
    });
    expect(() => webpSize(Buffer.from('not an image at all'))).toThrow(/WebP/);
  });
});
