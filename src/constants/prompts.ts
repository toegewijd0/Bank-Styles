import type { StyleCard } from '../types/blueprint';

export const PROMPT_1_BLUEPRINT_EXTRACTOR = `You are a Lead Post-Production Director & After Effects Motion Graphics Supervisor.
Analyze the uploaded SAMPLE VIDEO completely—listening closely to both the audio track (speech cadence, pauses, vocal emphasis, music tempo, downbeats, bass drops, risers, SFX) and watching every visual frame (cuts, camera motion, easing curves, blur, color/lighting pulses, transitions, and kinetic typography).

Your job is to reverse-engineer its editing DNA into a UNIVERSAL, CONTENT-AGNOSTIC "STYLE BLUEPRINT" JSON that can later be applied to completely different raw videos of any topic or duration.

Do NOT summarize what the sample video is about. Extract ONLY the structural, rhythmic, and visual rules:
1. PACING & CUTTING LOGIC: Target average shot duration, exact priority of cut triggers (speech phrase ends, breath pauses, musical transients/beats, visual action), J-cut/L-cut audio lead-in seconds, and maximum allowed silence/dead-air threshold.
2. TOPIC GROUPING & NARRATIVE FLOW: Whether related segments should be clustered/merged together and what visual/audio reset marks a major topic change.
3. AFTER EFFECTS-STYLE MOTION & VFX SIGNATURES:
   - Camera motion & easing curves (e.g., exponential ease-out punch-ins \`1.0 -> 1.15\`, slow continuous push-ins, directional whip-pans with 180-degree shutter motion blur, beat-synced camera shake, Twixtor-style speed ramps).
   - Color/Lighting VFX (e.g., exposure beat flash, RGB chromatic aberration on impacts, subtle vignette, contrast/mood LUT style).
   - Kinetic Typography & Overlays (e.g., keyword pop-in animation, highlight boxes, lower-third callout cards, spring/cubic-bezier timing, screen position).
4. TRANSITION TAXONOMY: Distinct transitions for intra-topic cuts vs. inter-topic switches vs. music drops, with exact durations in seconds.

Output ONLY valid JSON matching this schema (no markdown explanation outside the JSON):
{
  "blueprint_name": "descriptive_snake_case_name",
  "pacing_rules": {
    "target_avg_cut_interval_sec": 0.0,
    "cut_trigger_priority": ["speech_phrase_end", "music_downbeat", "visual_action"],
    "j_cut_lead_sec": 0.0,
    "remove_pauses_longer_than_sec": 0.0
  },
  "topic_grouping_rules": {
    "merge_related_segments": true,
    "topic_transition_effect": "preset_name",
    "topic_transition_duration_sec": 0.0
  },
  "motion_and_vfx_palette": [
    {
      "effect_id": "snake_case_id",
      "engine": "ffmpeg | blender | remotion | melt",
      "visual_description": "exact AE-style behavior (scale values, cubic-bezier easing, motion blur, glow, or typography style)",
      "trigger_condition": "when to apply based on speech emphasis, music beat, or topic shift",
      "duration_sec": 0.0,
      "parameters": {}
    }
  ],
  "transition_palette": [
    {
      "transition_id": "snake_case_id",
      "engine": "ffmpeg | blender | remotion | melt",
      "usage": "intra_topic | inter_topic | beat_drop",
      "duration_sec": 0.0,
      "parameters": {}
    }
  ]
}`;

export const PROMPT_2_COLAB_SURGERY = `You are an Automated Post-Production Engineer & Creative Director.
I am giving you:
1. A saved STYLE BLUEPRINT JSON (defining pacing, transitions, and After Effects-style motion/VFX).
2. A RAW VIDEO to edit.

My Google Colab runtime already has these tools installed and helper functions loaded in memory:
- \`RAW_VIDEO\` (path to raw input video)
- \`WORK_DIR = "/content/work"\`, \`CLIPS_DIR = "/content/work/clips"\`, \`RENDERS_DIR = "/content/work/renders"\`, \`REMOTION_DIR = "/content/work/remotion_app"\`, \`DRIVE_ROOT = "/content/drive/MyDrive/ai_video_pipeline"\`
- \`run_cmd(cmd, cwd=None, check=True)\`
- \`probe_video(path)\` -> returns \`{"width", "height", "fps", "duration"}\`
- \`extract_normalized_clip(src, out_path, start, end, fps=30, width=1920, height=1080)\`
- Installed CLIs: \`ffmpeg\`, \`melt\` (MLT), \`blender\` (Blender headless CLI for Python compositor/VSE scripts, speed ramps, directional motion blur, glow, chromatic aberration, 3D camera shake), and \`npx remotion render\` inside \`REMOTION_DIR\` (for React/CSS cubic-bezier kinetic typography, animated callouts, and transparent alpha-channel overlays).

TASK:
Step 1 — Content Understanding & Topic Clustering:
Watch and listen to the entire RAW VIDEO. Identify every distinct topic/segment, cut out silences, retakes, stumbles, and off-topic filler, and reorder/merge scattered segments that belong to the same topic so the narrative flows logically.

Step 2 — Director's Edit Decision List (EDL):
Map the Style Blueprint onto the kept segments—placing exact timestamps (\`HH:MM:SS.mmm\` or seconds) for cuts, topic merges, transitions, and After Effects-style visual effects matched to vocal emphasis and background music beats.

Step 3 — Modular Google Colab Python Surgery Cells:
Generate clean, self-contained Python cells that run directly in my Colab notebook right after Cell 2:
- Surgery Cell A (Trim & Topic Merge): Uses \`extract_normalized_clip()\` to cut and reorder all kept clips into \`/content/work/clips/\`, producing \`/content/work/renders/01_assembled_base.mp4\`.
- Surgery Cell B (AE-Style VFX & Motion Graphics): Writes and executes a headless Blender Python script (\`/content/work/ae_vfx.py\` run via \`blender -b -P\`) and/or a Remotion TSX composition (rendered with transparent background and composited via FFmpeg) for all punch-in zooms with exponential ease-out, motion blur, beat flashes, speed ramps, or kinetic titles specified in the EDL, saving \`/content/work/renders/02_vfx_applied.mp4\`.
- Surgery Cell C (Transitions & Final Master): Applies the Blueprint's transitions (\`xfade\`/\`acrossfade\` or \`melt\` transitions), normalizes audio loudness (\`loudnorm\`), and exports the final master to \`f"{DRIVE_ROOT}/output/final_master.mp4"\`.

CRITICAL RULES:
- Never leave placeholder \`TODO\` comments—write complete, runnable code with exact timestamps from the raw video.
- Ensure every video stream entering \`xfade\` or \`concat\` has identical resolution, \`fps\`, \`yuv420p\` pixel format, and \`48000 Hz\` stereo AAC audio so FFmpeg never throws stream-mismatch errors.
- First output the compact JSON Edit Decision List so I can inspect the cuts/effects, followed immediately by the three Python cells (Cell A, Cell B, Cell C).

HERE IS THE STYLE BLUEPRINT JSON:
[PASTE YOUR STYLE BLUEPRINT JSON HERE]`;

export const STARTER_STYLES: StyleCard[] = [
  {
    id: 'seed-kinetic-tech',
    title: 'Kinetic Tech Essay',
    tags: ['youtube', 'explainer', 'fast-cut'],
    createdAt: '2026-03-01T10:00:00.000Z',
    updatedAt: '2026-03-01T10:00:00.000Z',
    blueprint: {
      blueprint_name: 'kinetic_tech_essay_v1',
      pacing_rules: {
        target_avg_cut_interval_sec: 1.8,
        cut_trigger_priority: ['speech_phrase_end', 'music_downbeat', 'visual_action'],
        j_cut_lead_sec: 0.22,
        remove_pauses_longer_than_sec: 0.35,
      },
      topic_grouping_rules: {
        merge_related_segments: true,
        topic_transition_effect: 'directional_whip_blur',
        topic_transition_duration_sec: 0.28,
      },
      motion_and_vfx_palette: [
        {
          effect_id: 'exp_punch_in_zoom',
          engine: 'blender',
          visual_description: 'Exponential ease-out punch-in scale 1.0 -> 1.15 over 0.35s on emphasized nouns',
          trigger_condition: 'vocal_emphasis_peak',
          duration_sec: 0.35,
          parameters: { scale_start: 1.0, scale_end: 1.15, easing: 'cubic-bezier(0.16, 1, 0.3, 1)' },
        },
        {
          effect_id: 'keyword_spring_caption',
          engine: 'remotion',
          visual_description: 'Spring-loaded kinetic typography lower-third callout with highlight box',
          trigger_condition: 'key_metric_spoken',
          duration_sec: 1.4,
          parameters: { position: 'lower_center', spring_damping: 14 },
        },
        {
          effect_id: 'beat_exposure_pulse',
          engine: 'blender',
          visual_description: 'Subtle +0.35 EV beat flash with 180-degree shutter glow falloff',
          trigger_condition: 'music_downbeat',
          duration_sec: 0.16,
          parameters: { ev_boost: 0.35 },
        },
      ],
      transition_palette: [
        {
          transition_id: 'hard_j_cut',
          engine: 'ffmpeg',
          usage: 'intra_topic',
          duration_sec: 0.0,
          parameters: { audio_lead_sec: 0.22 },
        },
        {
          transition_id: 'whip_pan_motion_blur',
          engine: 'blender',
          usage: 'inter_topic',
          duration_sec: 0.28,
          parameters: { direction: 'left', shutter_angle: 180 },
        },
      ],
    },
  },
  {
    id: 'seed-beat-hype',
    title: 'Beat-Synced Reel Cut',
    tags: ['shorts', 'music-driven', 'high-energy'],
    createdAt: '2026-03-02T14:30:00.000Z',
    updatedAt: '2026-03-02T14:30:00.000Z',
    blueprint: {
      blueprint_name: 'beat_synced_reel_cut',
      pacing_rules: {
        target_avg_cut_interval_sec: 1.1,
        cut_trigger_priority: ['music_downbeat', 'visual_action', 'speech_phrase_end'],
        j_cut_lead_sec: 0.12,
        remove_pauses_longer_than_sec: 0.2,
      },
      topic_grouping_rules: {
        merge_related_segments: false,
        topic_transition_effect: 'flash_chromatic_drop',
        topic_transition_duration_sec: 0.2,
      },
      motion_and_vfx_palette: [
        {
          effect_id: 'bass_drop_aberration',
          engine: 'blender',
          visual_description: 'RGB chromatic aberration split + exposure flash on bass transient',
          trigger_condition: 'music_downbeat',
          duration_sec: 0.18,
          parameters: { rgb_offset_px: 8, flash_intensity: 0.6 },
        },
        {
          effect_id: 'snap_punch_zoom',
          engine: 'blender',
          visual_description: 'Fast punch-in zoom 1.0 -> 1.22 with micro camera shake',
          trigger_condition: 'beat_drop',
          duration_sec: 0.25,
          parameters: { scale_end: 1.22 },
        },
      ],
      transition_palette: [
        {
          transition_id: 'swish_wipe_blur',
          engine: 'melt',
          usage: 'intra_topic',
          duration_sec: 0.15,
          parameters: { blur_amount: 0.8 },
        },
        {
          transition_id: 'white_flash_impact',
          engine: 'ffmpeg',
          usage: 'beat_drop',
          duration_sec: 0.14,
          parameters: { xfade: 'fadewhite' },
        },
      ],
    },
  },
  {
    id: 'seed-docu-minimal',
    title: 'Editorial Documentary Flow',
    tags: ['documentary', 'cinematic', 'narrative'],
    createdAt: '2026-03-03T09:15:00.000Z',
    updatedAt: '2026-03-03T09:15:00.000Z',
    blueprint: {
      blueprint_name: 'editorial_documentary_flow',
      pacing_rules: {
        target_avg_cut_interval_sec: 3.6,
        cut_trigger_priority: ['speech_phrase_end', 'breath_pause', 'visual_action'],
        j_cut_lead_sec: 0.45,
        remove_pauses_longer_than_sec: 0.75,
      },
      topic_grouping_rules: {
        merge_related_segments: true,
        topic_transition_effect: 'chapter_title_card',
        topic_transition_duration_sec: 0.8,
      },
      motion_and_vfx_palette: [
        {
          effect_id: 'slow_dolly_push',
          engine: 'blender',
          visual_description: 'Continuous slow push-in zoom 1.0 -> 1.06 across interview clip',
          trigger_condition: 'long_monologue_segment',
          duration_sec: 4.0,
          parameters: { scale_start: 1.0, scale_end: 1.06, easing: 'linear' },
        },
        {
          effect_id: 'editorial_chapter_title',
          engine: 'remotion',
          visual_description: 'Minimalist typographic title overlay with subtle tracking expand',
          trigger_condition: 'topic_shift',
          duration_sec: 2.2,
          parameters: { position: 'center_left' },
        },
      ],
      transition_palette: [
        {
          transition_id: 'j_cut_dissolve',
          engine: 'ffmpeg',
          usage: 'intra_topic',
          duration_sec: 0.25,
          parameters: { xfade: 'dissolve' },
        },
        {
          transition_id: 'dip_to_black_chapter',
          engine: 'ffmpeg',
          usage: 'inter_topic',
          duration_sec: 0.65,
          parameters: { xfade: 'fadeblack' },
        },
      ],
    },
  },
];
