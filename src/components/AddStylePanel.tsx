import { useState, type FormEvent } from 'react';
import { Sparkles, AlertCircle } from 'lucide-react';
import {
  parseTagsInput,
  resolveStyleTitle,
  validateAndParseBlueprint,
} from '../utils/blueprintAnalyzer';
import type { StyleCard } from '../types/blueprint';

interface AddStylePanelProps {
  onSaveStyle: (card: StyleCard) => void;
}

const SAMPLE_PLACEHOLDER = `{
  "blueprint_name": "high_retention_explainer",
  "pacing_rules": {
    "target_avg_cut_interval_sec": 1.6,
    "cut_trigger_priority": ["speech_phrase_end", "music_downbeat"],
    "j_cut_lead_sec": 0.2,
    "remove_pauses_longer_than_sec": 0.35
  },
  "motion_and_vfx_palette": [
    {
      "effect_id": "exp_punch_zoom",
      "engine": "blender",
      "visual_description": "Exponential ease-out punch-in 1.0 -> 1.15"
    }
  ],
  "transition_palette": [
    {
      "transition_id": "whip_pan_blur",
      "engine": "blender",
      "usage": "inter_topic",
      "duration_sec": 0.25
    }
  ]
}`;

export function AddStylePanel({ onSaveStyle }: AddStylePanelProps) {
  const [titleInput, setTitleInput] = useState('');
  const [tagsInput, setTagsInput] = useState('');
  const [jsonInput, setJsonInput] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [justSaved, setJustSaved] = useState(false);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const parsed = validateAndParseBlueprint(jsonInput);
    if (!parsed.ok) {
      setError(parsed.error);
      return;
    }

    const now = new Date().toISOString();
    const newCard: StyleCard = {
      id: `style-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      title: resolveStyleTitle(titleInput, parsed.blueprint),
      tags: parseTagsInput(tagsInput),
      blueprint: parsed.blueprint,
      createdAt: now,
      updatedAt: now,
    };

    onSaveStyle(newCard);
    setTitleInput('');
    setTagsInput('');
    setJsonInput('');
    setError(null);
    setJustSaved(true);
    window.setTimeout(() => setJustSaved(false), 1800);
  };

  return (
    <section
      aria-labelledby="add-style-heading"
      className="rounded-xl border border-zinc-800 bg-[#111114] p-5 sm:p-6"
    >
      <div className="mb-4 flex flex-wrap items-baseline justify-between gap-2">
        <div>
          <h2
            id="add-style-heading"
            className="text-base font-semibold tracking-tight text-zinc-100"
          >
            Add New Style
          </h2>
          <p className="mt-0.5 text-sm text-zinc-400">
            Paste a Style Blueprint JSON from AI Studio Chat to generate a live preview card.
          </p>
        </div>
        {justSaved && (
          <span className="text-xs font-medium text-emerald-400">
            ✓ Saved to Style Bank
          </span>
        )}
      </div>

      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <div>
            <label
              htmlFor="style-title-input"
              className="mb-1.5 block text-xs font-medium text-zinc-300"
            >
              Custom Style Title
            </label>
            <input
              id="style-title-input"
              type="text"
              value={titleInput}
              onChange={(e) => setTitleInput(e.target.value)}
              placeholder="Optional — falls back to blueprint_name or Untitled Style"
              className="w-full rounded-lg border border-zinc-800 bg-zinc-950 px-3.5 py-2.5 text-sm text-zinc-100 placeholder:text-zinc-600 focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
            />
          </div>

          <div>
            <label
              htmlFor="style-tags-input"
              className="mb-1.5 block text-xs font-medium text-zinc-300"
            >
              Tags (comma-separated)
            </label>
            <input
              id="style-tags-input"
              type="text"
              value={tagsInput}
              onChange={(e) => setTagsInput(e.target.value)}
              placeholder="youtube, fast-cut, motion-graphics"
              className="w-full rounded-lg border border-zinc-800 bg-zinc-950 px-3.5 py-2.5 text-sm text-zinc-100 placeholder:text-zinc-600 focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
            />
          </div>
        </div>

        <div>
          <label
            htmlFor="style-json-textarea"
            className="mb-1.5 block text-xs font-medium text-zinc-300"
          >
            Style Blueprint JSON
          </label>
          <textarea
            id="style-json-textarea"
            rows={5}
            value={jsonInput}
            onChange={(e) => {
              setJsonInput(e.target.value);
              if (error) setError(null);
            }}
            placeholder={SAMPLE_PLACEHOLDER}
            spellCheck={false}
            className="w-full rounded-lg border border-zinc-800 bg-zinc-950 p-3.5 font-mono text-xs leading-relaxed text-zinc-200 placeholder:text-zinc-700 focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
          />
        </div>

        {error && (
          <div
            role="alert"
            className="flex items-start gap-2 rounded-lg border border-rose-500/40 bg-rose-950/35 px-3.5 py-2.5 text-xs text-rose-200"
          >
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-400" />
            <span>{error}</span>
          </div>
        )}

        <div className="flex flex-wrap items-center justify-end gap-3 pt-1">
          <button
            type="submit"
            className="inline-flex min-h-10 items-center justify-center gap-2 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-indigo-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-400 focus-visible:ring-offset-2 focus-visible:ring-offset-[#111114] whitespace-nowrap shrink-0"
          >
            <Sparkles className="h-4 w-4" />
            Save Style & Generate Thumbnail
          </button>
        </div>
      </form>
    </section>
  );
}
