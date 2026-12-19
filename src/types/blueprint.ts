export interface PacingRules {
  target_avg_cut_interval_sec?: number;
  cut_trigger_priority?: string[];
  j_cut_lead_sec?: number;
  remove_pauses_longer_than_sec?: number;
}

export interface TopicGroupingRules {
  merge_related_segments?: boolean;
  topic_transition_effect?: string;
  topic_transition_duration_sec?: number;
}

export interface MotionVfxItem {
  effect_id?: string;
  engine?: string;
  visual_description?: string;
  trigger_condition?: string;
  duration_sec?: number;
  parameters?: Record<string, unknown>;
}

export interface TransitionItem {
  transition_id?: string;
  engine?: string;
  usage?: string;
  duration_sec?: number;
  parameters?: Record<string, unknown>;
}

export interface StyleBlueprint {
  blueprint_name?: string;
  pacing_rules?: PacingRules;
  topic_grouping_rules?: TopicGroupingRules;
  motion_and_vfx_palette?: MotionVfxItem[];
  transition_palette?: TransitionItem[];
  [key: string]: unknown;
}

export interface StyleCard {
  id: string;
  title: string;
  tags: string[];
  blueprint: StyleBlueprint;
  createdAt: string;
  updatedAt: string;
  generatedThumbnail?: string;
  generatedThumbnailNote?: string;
  generatedThumbnailAt?: string;
  thumbnailViewMode?: 'gif' | 'hud';
}

export type EffectBadgeKey =
  | 'punch_zoom'
  | 'beat_flash'
  | 'whip_blur'
  | 'kinetic_text';

export interface ThumbnailAnalysis {
  cutIntervalSec: number | null;
  cadenceDurationSec: number;
  hasPunchZoom: boolean;
  hasBeatFlash: boolean;
  hasWhipBlur: boolean;
  hasKineticText: boolean;
  badges: string[];
  vfxCount: number;
  transitionCount: number;
  accentHue: 'indigo' | 'emerald' | 'amber' | 'rose';
}

export type ThumbnailVisualMode =
  | 'triptych_stack'
  | 'kinetic_callout'
  | 'beat_flash_portrait'
  | 'editorial_chapter'
  | 'split_glitch'
  | 'dynamic_montage';

export type ThumbnailMotif =
  | 'speaker_silhouette'
  | 'waveform_bars'
  | 'triptych_panels'
  | 'aperture_lens'
  | 'kinetic_type'
  | 'timeline_cuts';

export type ThumbnailTransition =
  | 'hard_cut'
  | 'whip_pan'
  | 'flash_white'
  | 'dissolve'
  | 'glitch_slice';

export interface ThumbnailSceneFrame {
  label: string;
  motif: ThumbnailMotif;
  scaleFrom: number;
  scaleTo: number;
  transition: ThumbnailTransition;
}

export interface AiThumbnailSpec {
  visualMode: ThumbnailVisualMode;
  headline: string;
  sublabel: string;
  styleNote: string;
  pacingSec: number;
  palette: {
    bgStart: string;
    bgEnd: string;
    accent: string;
    secondary: string;
    text: string;
  };
  fxFlags: {
    halftone: boolean;
    scanlines: boolean;
    chromaticAberration: boolean;
    filmGrain: boolean;
    vignette: boolean;
    beatFlash: boolean;
    punchZoom: boolean;
    cornerFrames: boolean;
  };
  sceneFrames: [ThumbnailSceneFrame, ThumbnailSceneFrame, ThumbnailSceneFrame];
}
