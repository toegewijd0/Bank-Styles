import type {
  AiThumbnailSpec,
  StyleBlueprint,
  ThumbnailMotif,
  ThumbnailSceneFrame,
  ThumbnailTransition,
  ThumbnailVisualMode,
} from '../types/blueprint.ts';

const VALID_VISUAL_MODES: readonly ThumbnailVisualMode[] = [
  'triptych_stack',
  'kinetic_callout',
  'beat_flash_portrait',
  'editorial_chapter',
  'split_glitch',
  'dynamic_montage',
];

const VALID_MOTIFS: readonly ThumbnailMotif[] = [
  'speaker_silhouette',
  'waveform_bars',
  'triptych_panels',
  'aperture_lens',
  'kinetic_type',
  'timeline_cuts',
];

const VALID_TRANSITIONS: readonly ThumbnailTransition[] = [
  'hard_cut',
  'whip_pan',
  'flash_white',
  'dissolve',
  'glitch_slice',
];

export const VISUAL_THUMBNAIL_SCHEMA = {
  type: 'object',
  properties: {
    visualMode: {
      type: 'string',
      enum: [...VALID_VISUAL_MODES],
      description: 'Primary compositional archetype matching the editing blueprint.',
    },
    headline: {
      type: 'string',
      description: 'Short uppercase 2-4 word visual headline embodying the style mood.',
    },
    sublabel: {
      type: 'string',
      description: 'Compact technical subtitle such as cut interval and signature VFX.',
    },
    styleNote: {
      type: 'string',
      description: 'One-sentence description of how the animated thumbnail represents the JSON.',
    },
    pacingSec: {
      type: 'number',
      description: 'Cut cadence duration in seconds between 1.2 and 4.2.',
    },
    palette: {
      type: 'object',
      properties: {
        bgStart: { type: 'string', description: 'Hex color like #11131a' },
        bgEnd: { type: 'string', description: 'Hex color like #09090d' },
        accent: { type: 'string', description: 'Vibrant hex accent color' },
        secondary: { type: 'string', description: 'Supporting hex accent color' },
        text: { type: 'string', description: 'High-contrast foreground hex color' },
      },
      required: ['bgStart', 'bgEnd', 'accent', 'secondary', 'text'],
    },
    fxFlags: {
      type: 'object',
      properties: {
        halftone: { type: 'boolean' },
        scanlines: { type: 'boolean' },
        chromaticAberration: { type: 'boolean' },
        filmGrain: { type: 'boolean' },
        vignette: { type: 'boolean' },
        beatFlash: { type: 'boolean' },
        punchZoom: { type: 'boolean' },
        cornerFrames: { type: 'boolean' },
      },
      required: [
        'halftone',
        'scanlines',
        'chromaticAberration',
        'filmGrain',
        'vignette',
        'beatFlash',
        'punchZoom',
        'cornerFrames',
      ],
    },
    sceneFrames: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          label: { type: 'string', description: 'Short 1-3 word cue label for this beat.' },
          motif: { type: 'string', enum: [...VALID_MOTIFS] },
          scaleFrom: { type: 'number' },
          scaleTo: { type: 'number' },
          transition: { type: 'string', enum: [...VALID_TRANSITIONS] },
        },
        required: ['label', 'motif', 'scaleFrom', 'scaleTo', 'transition'],
      },
    },
  },
  required: [
    'visualMode',
    'headline',
    'sublabel',
    'styleNote',
    'pacingSec',
    'palette',
    'fxFlags',
    'sceneFrames',
  ],
};

export function buildThumbnailPrompt(
  title: string,
  tags: string[],
  blueprint: StyleBlueprint
): string {
  const serialized = JSON.stringify(blueprint, null, 2);
  const clippedJson =
    serialized.length > 6500 ? `${serialized.slice(0, 6500)}\n... (truncated)` : serialized;

  return [
    `Style Title: ${title || 'Untitled Style'}`,
    `Tags: ${tags.length > 0 ? tags.join(', ') : 'none'}`,
    '',
    'Style Blueprint JSON:',
    clippedJson,
    '',
    'Design a 3-scene looping animated GIF preview specification that visually captures this editing style—its color grading/mood, pacing cadence, transitions, layout framing (e.g. triptych, documentary frame, kinetic typography, beat-sync flash), and motion/VFX signatures.',
    'Return ONLY valid JSON matching the requested schema.',
  ].join('\n');
}

function sanitizeHex(value: unknown, fallback: string): string {
  if (typeof value === 'string') {
    const trimmed = value.trim();
    if (/^#[0-9a-fA-F]{6}$/.test(trimmed)) {
      return trimmed;
    }
    if (/^#[0-9a-fA-F]{3}$/.test(trimmed)) {
      const r = trimmed[1];
      const g = trimmed[2];
      const b = trimmed[3];
      return `#${r}${r}${g}${g}${b}${b}`;
    }
  }
  return fallback;
}

function clampNum(value: unknown, min: number, max: number, fallback: number): number {
  if (typeof value === 'number' && Number.isFinite(value)) {
    return Math.min(max, Math.max(min, value));
  }
  return fallback;
}

function sanitizeText(value: unknown, fallback: string, maxLen: number): string {
  if (typeof value === 'string') {
    const cleaned = value.trim().replace(/\s+/g, ' ');
    if (cleaned.length > 0) {
      return cleaned.slice(0, maxLen);
    }
  }
  return fallback;
}

function pickEnum<T extends string>(value: unknown, allowed: readonly T[], fallback: T): T {
  if (typeof value === 'string' && (allowed as readonly string[]).includes(value)) {
    return value as T;
  }
  return fallback;
}

export function normalizeThumbnailSpec(
  raw: unknown,
  fallbackTitle: string,
  blueprint: StyleBlueprint
): AiThumbnailSpec {
  const obj =
    typeof raw === 'object' && raw !== null && !Array.isArray(raw)
      ? (raw as Record<string, unknown>)
      : {};

  const cutSec = blueprint.pacing_rules?.target_avg_cut_interval_sec;
  const defaultPacing =
    typeof cutSec === 'number' && Number.isFinite(cutSec) && cutSec > 0
      ? Math.min(4.2, Math.max(1.2, cutSec * 1.15))
      : 2.4;

  const paletteObj =
    typeof obj.palette === 'object' && obj.palette !== null
      ? (obj.palette as Record<string, unknown>)
      : {};

  const fxObj =
    typeof obj.fxFlags === 'object' && obj.fxFlags !== null
      ? (obj.fxFlags as Record<string, unknown>)
      : {};

  const rawFrames = Array.isArray(obj.sceneFrames) ? obj.sceneFrames : [];
  const defaultFrames: [ThumbnailSceneFrame, ThumbnailSceneFrame, ThumbnailSceneFrame] = [
    {
      label: 'OPENING HOOK',
      motif: 'speaker_silhouette',
      scaleFrom: 1.0,
      scaleTo: 1.12,
      transition: 'whip_pan',
    },
    {
      label: 'BEAT IMPACT',
      motif: 'kinetic_type',
      scaleFrom: 1.08,
      scaleTo: 1.18,
      transition: 'flash_white',
    },
    {
      label: 'VISUAL CUT',
      motif: 'timeline_cuts',
      scaleFrom: 1.0,
      scaleTo: 1.06,
      transition: 'dissolve',
    },
  ];

  const normalizedFrames = ([0, 1, 2] as const).map((idx): ThumbnailSceneFrame => {
    const candidate = rawFrames[idx];
    const base = defaultFrames[idx];
    if (typeof candidate !== 'object' || candidate === null || Array.isArray(candidate)) {
      return base;
    }
    const rec = candidate as Record<string, unknown>;
    return {
      label: sanitizeText(rec.label, base.label, 22).toUpperCase(),
      motif: pickEnum(rec.motif, VALID_MOTIFS, base.motif),
      scaleFrom: Number(clampNum(rec.scaleFrom, 0.85, 1.35, base.scaleFrom).toFixed(2)),
      scaleTo: Number(clampNum(rec.scaleTo, 0.9, 1.45, base.scaleTo).toFixed(2)),
      transition: pickEnum(rec.transition, VALID_TRANSITIONS, base.transition),
    };
  }) as [ThumbnailSceneFrame, ThumbnailSceneFrame, ThumbnailSceneFrame];

  return {
    visualMode: pickEnum(obj.visualMode, VALID_VISUAL_MODES, 'dynamic_montage'),
    headline: sanitizeText(obj.headline, fallbackTitle || 'STYLE PREVIEW', 28).toUpperCase(),
    sublabel: sanitizeText(
      obj.sublabel,
      typeof cutSec === 'number' ? `${cutSec.toFixed(1)}S PACE · AI PREVIEW` : 'AI STYLE PREVIEW',
      34
    ).toUpperCase(),
    styleNote: sanitizeText(
      obj.styleNote,
      'AI-choreographed visual loop derived from your saved blueprint pacing, transitions, and VFX.',
      140
    ),
    pacingSec: Number(clampNum(obj.pacingSec, 1.2, 4.2, defaultPacing).toFixed(2)),
    palette: {
      bgStart: sanitizeHex(paletteObj.bgStart, '#131624'),
      bgEnd: sanitizeHex(paletteObj.bgEnd, '#09090d'),
      accent: sanitizeHex(paletteObj.accent, '#6366f1'),
      secondary: sanitizeHex(paletteObj.secondary, '#10b981'),
      text: sanitizeHex(paletteObj.text, '#f4f4f5'),
    },
    fxFlags: {
      halftone: Boolean(fxObj.halftone),
      scanlines: Boolean(fxObj.scanlines),
      chromaticAberration: Boolean(fxObj.chromaticAberration),
      filmGrain: fxObj.filmGrain !== false,
      vignette: fxObj.vignette !== false,
      beatFlash: Boolean(fxObj.beatFlash),
      punchZoom: fxObj.punchZoom !== false,
      cornerFrames: fxObj.cornerFrames !== false,
    },
    sceneFrames: normalizedFrames,
  };
}
