import { useEffect, useState } from 'react';
import { X, Copy, Check, Save, AlertCircle } from 'lucide-react';
import {
  formatBlueprintJson,
  parseTagsInput,
  resolveStyleTitle,
  validateAndParseBlueprint,
} from '../utils/blueprintAnalyzer';
import type { StyleCard } from '../types/blueprint';

interface BlueprintModalProps {
  card: StyleCard | null;
  onClose: () => void;
  onSaveEdit: (updated: StyleCard) => void;
  onCopyText: (text: string) => Promise<boolean>;
}

export function BlueprintModal({
  card,
  onClose,
  onSaveEdit,
  onCopyText,
}: BlueprintModalProps) {
  const [title, setTitle] = useState('');
  const [tagsRaw, setTagsRaw] = useState('');
  const [jsonText, setJsonText] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [savedFeedback, setSavedFeedback] = useState(false);

  useEffect(() => {
    if (card) {
      setTitle(card.title);
      setTagsRaw(card.tags.join(', '));
      setJsonText(formatBlueprintJson(card.blueprint));
      setError(null);
      setCopied(false);
      setSavedFeedback(false);
    }
  }, [card]);

  useEffect(() => {
    if (!card) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [card, onClose]);

  if (!card) return null;

  const handleCopy = async () => {
    const ok = await onCopyText(jsonText);
    if (ok) {
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    }
  };

  const handleSave = () => {
    const parsed = validateAndParseBlueprint(jsonText);
    if (!parsed.ok) {
      setError(parsed.error);
      return;
    }

    const updated: StyleCard = {
      ...card,
      title: resolveStyleTitle(title, parsed.blueprint),
      tags: parseTagsInput(tagsRaw),
      blueprint: parsed.blueprint,
      updatedAt: new Date().toISOString(),
    };

    onSaveEdit(updated);
    setJsonText(formatBlueprintJson(parsed.blueprint));
    setError(null);
    setSavedFeedback(true);
    window.setTimeout(() => setSavedFeedback(false), 1800);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="blueprint-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="flex max-h-[90vh] w-full max-w-3xl flex-col overflow-hidden rounded-xl border border-zinc-800 bg-[#111114] shadow-2xl">
        <div className="flex items-center justify-between gap-4 border-b border-zinc-800 px-5 py-4">
          <div className="min-w-0">
            <h2
              id="blueprint-modal-title"
              className="truncate text-base font-semibold text-zinc-100"
            >
              Inspect & Edit Blueprint
            </h2>
            <p className="mt-0.5 truncate font-mono text-xs text-zinc-400">
              {card.title}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close blueprint modal"
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-zinc-800 text-zinc-400 transition-colors hover:border-zinc-700 hover:bg-zinc-900 hover:text-zinc-100"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex-1 space-y-4 overflow-y-auto p-5">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="modal-style-title"
                className="mb-1.5 block text-xs font-medium text-zinc-300"
              >
                Style Title
              </label>
              <input
                id="modal-style-title"
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="w-full rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-2 text-sm text-zinc-100 focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
              />
            </div>

            <div>
              <label
                htmlFor="modal-style-tags"
                className="mb-1.5 block text-xs font-medium text-zinc-300"
              >
                Tags
              </label>
              <input
                id="modal-style-tags"
                type="text"
                value={tagsRaw}
                onChange={(e) => setTagsRaw(e.target.value)}
                placeholder="youtube, fast-cut"
                className="w-full rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-2 text-sm text-zinc-100 focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="modal-style-json"
              className="mb-1.5 block text-xs font-medium text-zinc-300"
            >
              Formatted Blueprint JSON
            </label>
            <textarea
              id="modal-style-json"
              rows={15}
              value={jsonText}
              onChange={(e) => {
                setJsonText(e.target.value);
                if (error) setError(null);
              }}
              spellCheck={false}
              className="w-full rounded-lg border border-zinc-800 bg-zinc-950 p-3.5 font-mono text-xs leading-relaxed text-zinc-200 focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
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
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-zinc-800 px-5 py-3.5">
          <button
            type="button"
            onClick={handleCopy}
            className={`inline-flex min-h-9 items-center gap-1.5 rounded-lg border px-3.5 py-2 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
              copied
                ? 'border-emerald-500/50 bg-emerald-950/60 text-emerald-300'
                : 'border-zinc-700 bg-zinc-900 text-zinc-200 hover:bg-zinc-800'
            }`}
          >
            {copied ? (
              <>
                <Check className="h-3.5 w-3.5" />
                ✓ Copied!
              </>
            ) : (
              <>
                <Copy className="h-3.5 w-3.5" />
                Copy Blueprint JSON
              </>
            )}
          </button>

          <div className="flex items-center gap-2.5">
            {savedFeedback && (
              <span className="text-xs font-medium text-emerald-400">
                ✓ Changes saved
              </span>
            )}
            <button
              type="button"
              onClick={onClose}
              className="min-h-9 rounded-lg border border-zinc-800 bg-zinc-950 px-3.5 py-2 text-xs font-medium text-zinc-300 transition-colors hover:bg-zinc-900 whitespace-nowrap shrink-0"
            >
              Close
            </button>
            <button
              type="button"
              onClick={handleSave}
              className="inline-flex min-h-9 items-center gap-1.5 rounded-lg bg-indigo-600 px-4 py-2 text-xs font-medium text-white transition-colors hover:bg-indigo-500 whitespace-nowrap shrink-0"
            >
              <Save className="h-3.5 w-3.5" />
              Save Changes
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
