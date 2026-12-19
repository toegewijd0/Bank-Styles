import test from 'node:test';
import assert from 'node:assert/strict';
import {
  analyzeBlueprintForThumbnail,
  parseImportedBank,
  parseTagsInput,
  resolveStyleTitle,
  serializeBankExport,
  validateAndParseBlueprint,
} from './blueprintAnalyzer';
import type { StyleBlueprint, StyleCard } from '../types/blueprint';

test('validateAndParseBlueprint rejects empty and malformed JSON', () => {
  const empty = validateAndParseBlueprint('   ');
  assert.equal(empty.ok, false);

  const badJson = validateAndParseBlueprint('{bad json');
  assert.equal(badJson.ok, false);

  const arrayJson = validateAndParseBlueprint('[]');
  assert.equal(arrayJson.ok, false);
});

test('validateAndParseBlueprint accepts valid blueprint JSON', () => {
  const res = validateAndParseBlueprint(
    JSON.stringify({
      blueprint_name: 'fast_cut_tech',
      pacing_rules: { target_avg_cut_interval_sec: 1.5 },
      motion_and_vfx_palette: [],
      transition_palette: [],
    })
  );
  assert.equal(res.ok, true);
  if (res.ok) {
    assert.equal(res.blueprint.blueprint_name, 'fast_cut_tech');
  }
});

test('resolveStyleTitle falls back from custom title to blueprint_name to Untitled Style', () => {
  assert.equal(resolveStyleTitle('My Custom Style', { blueprint_name: 'snake_name' }), 'My Custom Style');
  assert.equal(resolveStyleTitle('   ', { blueprint_name: 'snake_name' }), 'snake_name');
  assert.equal(resolveStyleTitle('', {}), 'Untitled Style');
});

test('parseTagsInput deduplicates, strips hashes, and normalizes spaces', () => {
  assert.deepEqual(parseTagsInput('YouTube, #Fast Cut, youtube,  Reels '), [
    'youtube',
    'fast-cut',
    'reels',
  ]);
  assert.deepEqual(parseTagsInput('   '), []);
});

test('analyzeBlueprintForThumbnail detects all 4 VFX/motion signatures and counts', () => {
  const bp: StyleBlueprint = {
    blueprint_name: 'full_ae_combo',
    pacing_rules: { target_avg_cut_interval_sec: 1.4 },
    motion_and_vfx_palette: [
      { effect_id: 'punch_zoom', visual_description: 'Exponential ease-out punch-in 1.0 -> 1.15' },
      { effect_id: 'beat_flash', visual_description: 'Exposure flash with RGB chromatic aberration on beat' },
      { effect_id: 'kinetic_title', visual_description: 'Spring kinetic typography callout' },
    ],
    transition_palette: [
      { transition_id: 'whip_pan', usage: 'inter_topic', duration_sec: 0.25 },
      { transition_id: 'hard_cut', usage: 'intra_topic', duration_sec: 0 },
    ],
  };

  const analysis = analyzeBlueprintForThumbnail(bp);
  assert.equal(analysis.cutIntervalSec, 1.4);
  assert.equal(analysis.hasPunchZoom, true);
  assert.equal(analysis.hasBeatFlash, true);
  assert.equal(analysis.hasWhipBlur, true);
  assert.equal(analysis.hasKineticText, true);
  assert.deepEqual(analysis.badges, [
    'AE Punch-Zoom',
    'Beat Flash/FX',
    'Whip/Blur',
    'Kinetic Text',
  ]);
  assert.equal(analysis.vfxCount, 3);
  assert.equal(analysis.transitionCount, 2);
});

test('analyzeBlueprintForThumbnail avoids false positives on substrings like expand', () => {
  const bp: StyleBlueprint = {
    blueprint_name: 'editorial_docu',
    pacing_rules: { target_avg_cut_interval_sec: 3.6 },
    motion_and_vfx_palette: [
      { effect_id: 'chapter_title', visual_description: 'Minimalist title with subtle tracking expand' },
    ],
    transition_palette: [{ transition_id: 'dissolve', usage: 'intra_topic', duration_sec: 0.3 }],
  };
  const analysis = analyzeBlueprintForThumbnail(bp);
  assert.equal(analysis.hasKineticText, true);
  assert.equal(analysis.hasWhipBlur, false);
});

test('serializeBankExport and parseImportedBank round-trip style cards cleanly', () => {
  const sampleCard: StyleCard = {
    id: 'card-1',
    title: 'Test Style',
    tags: ['vlog', 'fast'],
    createdAt: '2026-03-01T00:00:00.000Z',
    updatedAt: '2026-03-01T00:00:00.000Z',
    blueprint: {
      blueprint_name: 'test_style',
      pacing_rules: { target_avg_cut_interval_sec: 2.0 },
      motion_and_vfx_palette: [],
      transition_palette: [],
    },
  };

  const exported = serializeBankExport([sampleCard]);
  const imported = parseImportedBank(exported);
  assert.equal(imported.ok, true);
  if (imported.ok) {
    assert.equal(imported.cards.length, 1);
    assert.equal(imported.cards[0].title, 'Test Style');
    assert.deepEqual(imported.cards[0].tags, ['vlog', 'fast']);
  }
});
