import test from 'node:test';
import assert from 'node:assert/strict';
import { buildThumbnailPrompt, normalizeThumbnailSpec } from './thumbnailSpec.ts';
import { encodeRgbaFramesToGifDataUrl } from './gifEncoder.ts';
import type { StyleBlueprint } from '../types/blueprint.ts';

test('buildThumbnailPrompt includes title, tags, and blueprint JSON fields', () => {
  const bp: StyleBlueprint = {
    blueprint_name: 'triptych_warfare_reel',
    pacing_rules: { target_avg_cut_interval_sec: 1.4 },
    motion_and_vfx_palette: [{ effect_id: 'block_glitch', engine: 'ffmpeg' }],
  };
  const prompt = buildThumbnailPrompt('Warfare Reel', ['shorts', 'cinematic'], bp);
  assert.match(prompt, /Warfare Reel/);
  assert.match(prompt, /shorts, cinematic/);
  assert.match(prompt, /triptych_warfare_reel/);
  assert.match(prompt, /block_glitch/);
});

test('normalizeThumbnailSpec clamps invalid values and produces 3 valid scene frames', () => {
  const bp: StyleBlueprint = {
    blueprint_name: 'docu_style',
    pacing_rules: { target_avg_cut_interval_sec: 3.0 },
  };
  const spec = normalizeThumbnailSpec(
    {
      visualMode: 'invalid_mode',
      headline: '   golden   hour   cuts  ',
      pacingSec: 99,
      palette: {
        bgStart: '#123',
        bgEnd: 'not-a-hex',
        accent: '#f59e0b',
        secondary: '#10b981',
        text: '#ffffff',
      },
      fxFlags: { halftone: true, chromaticAberration: false },
      sceneFrames: [
        { label: 'beat one', motif: 'triptych_panels', scaleFrom: 0.2, scaleTo: 5.0, transition: 'glitch_slice' },
      ],
    },
    'Fallback Title',
    bp
  );

  assert.equal(spec.visualMode, 'dynamic_montage');
  assert.equal(spec.headline, 'GOLDEN HOUR CUTS');
  assert.equal(spec.pacingSec, 4.2);
  assert.equal(spec.palette.bgStart, '#112233');
  assert.equal(spec.palette.bgEnd, '#09090d');
  assert.equal(spec.sceneFrames.length, 3);
  assert.equal(spec.sceneFrames[0].motif, 'triptych_panels');
  assert.equal(spec.sceneFrames[0].scaleFrom, 0.85);
  assert.equal(spec.sceneFrames[0].scaleTo, 1.45);
  assert.equal(spec.sceneFrames[0].transition, 'glitch_slice');
});

test('encodeRgbaFramesToGifDataUrl outputs a valid base64 GIF89a data URL', () => {
  const w = 16;
  const h = 16;
  const frame1 = new Uint8ClampedArray(w * h * 4);
  const frame2 = new Uint8ClampedArray(w * h * 4);
  for (let i = 0; i < w * h; i++) {
    frame1[i * 4] = 240;
    frame1[i * 4 + 1] = 60;
    frame1[i * 4 + 2] = 60;
    frame1[i * 4 + 3] = 255;

    frame2[i * 4] = 40;
    frame2[i * 4 + 1] = 180;
    frame2[i * 4 + 2] = 240;
    frame2[i * 4 + 3] = 255;
  }

  const dataUrl = encodeRgbaFramesToGifDataUrl([frame1, frame2], w, h, 100);
  assert.ok(dataUrl.startsWith('data:image/gif;base64,'));
  const rawBytes = Buffer.from(dataUrl.split(',')[1], 'base64');
  assert.equal(rawBytes.subarray(0, 3).toString('ascii'), 'GIF');
});
