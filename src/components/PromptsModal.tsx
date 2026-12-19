import { useEffect, useState } from 'react';
import { X, Copy, Check } from 'lucide-react';
import {
  PROMPT_1_BLUEPRINT_EXTRACTOR,
  PROMPT_2_COLAB_SURGERY,
} from '../constants/prompts';

interface PromptsModalProps {
  open: boolean;
  onClose: () => void;
  onCopyText: (text: string) => Promise<boolean>;
}

export function PromptsModal({ open, onClose, onCopyText }: PromptsModalProps) {
  const [copiedPrompt, setCopiedPrompt] = useState<'p1' | 'p2' | null>(null);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  const handleCopy = async (id: 'p1' | 'p2', content: string) => {
    const ok = await onCopyText(content);
    if (ok) {
      setCopiedPrompt(id);
      window.setTimeout(() => setCopiedPrompt(null), 1800);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="studio-prompts-title"
      className="fixed inset-0 z-50 flex justify-end bg-black/80"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="flex h-full w-full max-w-3xl flex-col border-l border-zinc-800 bg-[#111114] shadow-2xl">
        <div className="flex items-center justify-between gap-4 border-b border-zinc-800 px-6 py-4">
          <div>
            <h2
              id="studio-prompts-title"
              className="text-base font-semibold text-zinc-100"
            >
              Studio Prompts
            </h2>
            <p className="mt-0.5 text-xs text-zinc-400">
              One-click reference prompts for Google AI Studio Chat and Google Colab surgery cells.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Studio Prompts"
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-zinc-800 text-zinc-400 transition-colors hover:border-zinc-700 hover:bg-zinc-900 hover:text-zinc-100"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex-1 space-y-6 overflow-y-auto p-6">
          {/* Prompt 1 */}
          <section className="space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 className="text-sm font-semibold text-zinc-100">
                  Prompt 1: Sample Video → Style Blueprint JSON
                </h3>
                <p className="text-xs text-zinc-400">
                  Upload your reference edit into Google AI Studio Chat and paste this prompt.
                </p>
              </div>
              <button
                type="button"
                onClick={() => handleCopy('p1', PROMPT_1_BLUEPRINT_EXTRACTOR)}
                className={`inline-flex min-h-9 items-center gap-1.5 rounded-lg border px-3.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                  copiedPrompt === 'p1'
                    ? 'border-emerald-500/50 bg-emerald-950/60 text-emerald-300'
                    : 'border-indigo-500/40 bg-indigo-950/40 text-indigo-200 hover:bg-indigo-900/50'
                }`}
              >
                {copiedPrompt === 'p1' ? (
                  <>
                    <Check className="h-3.5 w-3.5" />
                    ✓ Copied!
                  </>
                ) : (
                  <>
                    <Copy className="h-3.5 w-3.5" />
                    Copy Prompt 1
                  </>
                )}
              </button>
            </div>

            <pre className="max-h-72 overflow-auto rounded-lg border border-zinc-800 bg-zinc-950 p-4 font-mono text-xs leading-relaxed text-zinc-300 whitespace-pre-wrap">
              {PROMPT_1_BLUEPRINT_EXTRACTOR}
            </pre>
          </section>

          {/* Prompt 2 */}
          <section className="space-y-2.5 border-t border-zinc-800 pt-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 className="text-sm font-semibold text-zinc-100">
                  Prompt 2: Style Blueprint + Raw Video → Colab Surgery Cells A, B, C
                </h3>
                <p className="text-xs text-zinc-400">
                  Paste alongside your raw video and copied Style Blueprint JSON to generate Colab cells.
                </p>
              </div>
              <button
                type="button"
                onClick={() => handleCopy('p2', PROMPT_2_COLAB_SURGERY)}
                className={`inline-flex min-h-9 items-center gap-1.5 rounded-lg border px-3.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                  copiedPrompt === 'p2'
                    ? 'border-emerald-500/50 bg-emerald-950/60 text-emerald-300'
                    : 'border-emerald-500/40 bg-emerald-950/40 text-emerald-200 hover:bg-emerald-900/50'
                }`}
              >
                {copiedPrompt === 'p2' ? (
                  <>
                    <Check className="h-3.5 w-3.5" />
                    ✓ Copied!
                  </>
                ) : (
                  <>
                    <Copy className="h-3.5 w-3.5" />
                    Copy Prompt 2
                  </>
                )}
              </button>
            </div>

            <pre className="max-h-80 overflow-auto rounded-lg border border-zinc-800 bg-zinc-950 p-4 font-mono text-xs leading-relaxed text-zinc-300 whitespace-pre-wrap">
              {PROMPT_2_COLAB_SURGERY}
            </pre>
          </section>
        </div>
      </div>
    </div>
  );
}
