import gifenc from 'gifenc';

const { GIFEncoder, quantize, applyPalette } =
  typeof gifenc.GIFEncoder === 'function'
    ? gifenc
    : ((gifenc as unknown as { default: typeof gifenc }).default ?? gifenc);

function uint8ToBase64(bytes: Uint8Array): string {
  if (typeof Buffer !== 'undefined') {
    return Buffer.from(bytes).toString('base64');
  }
  let binary = '';
  const chunkSize = 0x8000;
  for (let i = 0; i < bytes.length; i += chunkSize) {
    const chunk = bytes.subarray(i, i + chunkSize);
    binary += String.fromCharCode(...chunk);
  }
  return btoa(binary);
}

/**
 * Encodes a sequence of RGBA Uint8ClampedArray/Uint8Array frames into a looping GIF89a data URL.
 */
export function encodeRgbaFramesToGifDataUrl(
  frames: ArrayLike<Uint8Array | Uint8ClampedArray>,
  width: number,
  height: number,
  delayMs = 90
): string {
  if (frames.length === 0) {
    throw new Error('At least one RGBA frame is required to encode a GIF.');
  }
  const gif = GIFEncoder();
  const expectedLength = width * height * 4;

  for (let i = 0; i < frames.length; i++) {
    const rgba = frames[i];
    if (rgba.length !== expectedLength) {
      throw new Error(`Frame ${i} has invalid length ${rgba.length} (expected ${expectedLength}).`);
    }
    const palette = quantize(rgba, 128);
    const index = applyPalette(rgba, palette);
    gif.writeFrame(index, width, height, {
      palette,
      delay: delayMs,
      repeat: i === 0 ? 0 : undefined,
    });
  }

  gif.finish();
  const bytes = gif.bytes();
  return `data:image/gif;base64,${uint8ToBase64(bytes)}`;
}
