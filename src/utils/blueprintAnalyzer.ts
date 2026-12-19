import type { StyleBlueprint, StyleCard, ThumbnailAnalysis } from '../types/blueprint';

export interface ParseResult {
  ok: true;
  blueprint: StyleBlueprint;
}

export interface ParseError {
  ok: false;
  error: string;
}

export function validateAndParseBlueprint(rawJson: string): ParseResult | ParseError {
  const trimmed = rawJson.trim();
  if (!trimmed) {
    return { ok: false, error: 'Paste a Style Blueprint JSON payload before saving.' };
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(trimmed);
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Invalid JSON syntax';
    return { ok: false, error: `Invalid JSON: ${msg}` };
  }

  if (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed)) {
    return {
      ok: false,
      error: 'Style Blueprint must be a JSON object (e.g. { "blueprint_name": "...", ... }).',
    };
  }

  const bp = parsed as StyleBlueprint;

  if (
    bp.pacing_rules !== undefined &&
    (typeof bp.pacing_rules !== 'object' || bp.pacing_rules === null || Array.isArray(bp.pacing_rules))
  ) {
    return { ok: false, error: '"pacing_rules" must be a JSON object when provided.' };
  }

  if (
    bp.motion_and_vfx_palette !== undefined &&
    !Array.isArray(bp.motion_and_vfx_palette)
  ) {
    return { ok: false, error: '"motion_and_vfx_palette" must be a JSON array when provided.' };
  }

  if (bp.transition_palette !== undefined && !Array.isArray(bp.transition_palette)) {
    return { ok: false, error: '"transition_palette" must be a JSON array when provided.' };
  }

  return { ok: true, blueprint: bp };
}

export function resolveStyleTitle(customTitle: string, blueprint: StyleBlueprint): string {
  const cleanedCustom = customTitle.trim();
  if (cleanedCustom.length > 0) {
    return cleanedCustom;
  }

  if (typeof blueprint.blueprint_name === 'string' && blueprint.blueprint_name.trim().length > 0) {
    return blueprint.blueprint_name.trim();
  }

  return 'Untitled Style';
}

export function parseTagsInput(rawTags: string): string[] {
  if (!rawTags.trim()) {
    return [];
  }

  const seen = new Set<string>();
  const tags: string[] = [];

  for (const part of rawTags.split(',')) {
    const cleaned = part.trim().replace(/^#+/, '').toLowerCase().replace(/\s+/g, '-');
    if (cleaned && !seen.has(cleaned)) {
      seen.add(cleaned);
      tags.push(cleaned);
    }
  }

  return tags;
}

export function analyzeBlueprintForThumbnail(blueprint: StyleBlueprint): ThumbnailAnalysis {
  const rawCutInterval = blueprint.pacing_rules?.target_avg_cut_interval_sec;
  const cutIntervalSec =
    typeof rawCutInterval === 'number' && Number.isFinite(rawCutInterval) && rawCutInterval > 0
      ? Number(rawCutInterval.toFixed(2))
      : null;

  // Map cut interval into a comfortable live CSS loop duration (1.4s .. 4.4s)
  const cadenceDurationSec = cutIntervalSec
    ? Math.min(4.4, Math.max(1.4, cutIntervalSec * 1.15))
    : 2.8;

  const vfxList = Array.isArray(blueprint.motion_and_vfx_palette)
    ? blueprint.motion_and_vfx_palette
    : [];
  const transitionList = Array.isArray(blueprint.transition_palette)
    ? blueprint.transition_palette
    : [];

  const searchableCorpus = [
    JSON.stringify(vfxList),
    JSON.stringify(transitionList),
    typeof blueprint.topic_grouping_rules?.topic_transition_effect === 'string'
      ? blueprint.topic_grouping_rules.topic_transition_effect
      : '',
  ]
    .join(' ')
    .toLowerCase();

  const hasPunchZoom = /(?<![a-z])(zoom|punch|push-in|push_in|scale|dolly)(?![a-z])/.test(searchableCorpus);
  const hasBeatFlash = /(?<![a-z])(flash|beat|glow|aberration|pulse|exposure|chromatic)(?![a-z])/.test(searchableCorpus);
  const hasWhipBlur = /(?<![a-z])(whip|pan|slide|wipe|blur|swish)(?![a-z])/.test(searchableCorpus);
  const hasKineticText = /(?<![a-z])(typography|title|caption|callout|text|lower-third|lower_third|keyword)(?![a-z])/.test(
    searchableCorpus
  );

  const badges: string[] = [];
  if (hasPunchZoom) badges.push('AE Punch-Zoom');
  if (hasBeatFlash) badges.push('Beat Flash/FX');
  if (hasWhipBlur) badges.push('Whip/Blur');
  if (hasKineticText) badges.push('Kinetic Text');

  let accentHue: ThumbnailAnalysis['accentHue'] = 'indigo';
  if (hasBeatFlash && !hasKineticText) {
    accentHue = 'rose';
  } else if (hasKineticText && hasPunchZoom) {
    accentHue = 'indigo';
  } else if (hasWhipBlur) {
    accentHue = 'emerald';
  } else if (cutIntervalSec !== null && cutIntervalSec >= 3) {
    accentHue = 'amber';
  }

  return {
    cutIntervalSec,
    cadenceDurationSec: Number(cadenceDurationSec.toFixed(2)),
    hasPunchZoom,
    hasBeatFlash,
    hasWhipBlur,
    hasKineticText,
    badges,
    vfxCount: vfxList.length,
    transitionCount: transitionList.length,
    accentHue,
  };
}

export function formatBlueprintJson(blueprint: StyleBlueprint): string {
  return JSON.stringify(blueprint, null, 2);
}

export function serializeBankExport(cards: StyleCard[]): string {
  return JSON.stringify(
    {
      version: 1,
      exportedAt: new Date().toISOString(),
      styles: cards,
    },
    null,
    2
  );
}

export interface ImportBankResult {
  ok: true;
  cards: StyleCard[];
}

export interface ImportBankError {
  ok: false;
  error: string;
}

function normalizeImportedCard(item: unknown, index: number): StyleCard | null {
  if (typeof item !== 'object' || item === null || Array.isArray(item)) {
    return null;
  }

  const record = item as Record<string, unknown>;

  // Case 1: Exported StyleCard shape ({ title, tags, blueprint, ... })
  if (
    typeof record.blueprint === 'object' &&
    record.blueprint !== null &&
    !Array.isArray(record.blueprint)
  ) {
    const bp = record.blueprint as StyleBlueprint;
    const title = resolveStyleTitle(typeof record.title === 'string' ? record.title : '', bp);
    const tags = Array.isArray(record.tags)
      ? record.tags
          .filter((t): t is string => typeof t === 'string')
          .map((t) => t.trim().replace(/^#+/, '').toLowerCase())
          .filter(Boolean)
      : [];
    const now = new Date().toISOString();
    return {
      id: typeof record.id === 'string' && record.id.trim() ? record.id : `imported-${Date.now()}-${index}`,
      title,
      tags,
      blueprint: bp,
      createdAt: typeof record.createdAt === 'string' ? record.createdAt : now,
      updatedAt: typeof record.updatedAt === 'string' ? record.updatedAt : now,
    };
  }

  // Case 2: Raw StyleBlueprint object directly
  if (
    'blueprint_name' in record ||
    'pacing_rules' in record ||
    'motion_and_vfx_palette' in record ||
    'transition_palette' in record
  ) {
    const bp = record as StyleBlueprint;
    const now = new Date().toISOString();
    return {
      id: `imported-${Date.now()}-${index}`,
      title: resolveStyleTitle('', bp),
      tags: [],
      blueprint: bp,
      createdAt: now,
      updatedAt: now,
    };
  }

  return null;
}

export function parseImportedBank(rawText: string): ImportBankResult | ImportBankError {
  let parsed: unknown;
  try {
    parsed = JSON.parse(rawText);
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Invalid JSON file';
    return { ok: false, error: `Import failed: ${msg}` };
  }

  let rawItems: unknown[] = [];

  if (Array.isArray(parsed)) {
    rawItems = parsed;
  } else if (typeof parsed === 'object' && parsed !== null) {
    const obj = parsed as Record<string, unknown>;
    if (Array.isArray(obj.styles)) {
      rawItems = obj.styles;
    } else {
      rawItems = [obj];
    }
  } else {
    return { ok: false, error: 'Import file must contain a JSON bank object or array of styles.' };
  }

  const cards = rawItems
    .map((item, idx) => normalizeImportedCard(item, idx))
    .filter((card): card is StyleCard => card !== null);

  if (cards.length === 0) {
    return { ok: false, error: 'No valid editing style blueprints found in imported file.' };
  }

  return { ok: true, cards };
}
