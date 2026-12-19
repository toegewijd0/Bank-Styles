import { useState } from 'react';
import { Copy, Check, Eye, Sparkles, Loader2, Download, AlertCircle } from 'lucide-react';
import { AnimatedThumbnail } from './AnimatedThumbnail';
import { formatBlueprintJson } from '../utils/blueprintAnalyzer';
import type { StyleCard } from '../types/blueprint';

interface StyleCardItemProps {
  card: StyleCard;
  onView: (card: StyleCard) => void;
  onRequestDelete: (card: StyleCard) => void;
  onCopyText: (text: string) => Promise<boolean>;
  onGenerateThumbnail: (card: StyleCard) => void;
  onToggleThumbnailMode: (cardId: string) => void;
  isGenerating?: boolean;
  thumbnailError?: string | null;
  onDismissError?: (cardId: string) => void;
}

export function StyleCardItem({
  card,
  onView,
  onRequestDelete,
  onCopyText,
  onGenerateThumbnail,
  onToggleThumbnailMode,
  isGenerating = false,
  thumbnailError = null,
  onDismissError,
}: StyleCardItemProps) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    const ok = await onCopyText(formatBlueprintJson(card.blueprint));
    if (ok) {
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    }
  };

  const handleDownloadGif = () => {
    if (!card.generatedThumbnail) return;
    const link = document.createElement('a');
    link.href = card.generatedThumbnail;
    const slug = card.title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'style';
    link.download = `${slug}-thumbnail.gif`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <article
      data-testid="style-card"
      className="flex flex-col justify-between rounded-xl border border-zinc-800 bg-[#111114] p-4 transition-colors hover:border-zinc-700"
    >
      <div>
        <AnimatedThumbnail
          title={card.title}
          blueprint={card.blueprint}
          generatedThumbnail={card.generatedThumbnail}
          thumbnailViewMode={card.thumbnailViewMode}
          isGenerating={isGenerating}
          onToggleViewMode={() => onToggleThumbnailMode(card.id)}
        />

        {card.generatedThumbnailNote && card.generatedThumbnail && (
          <p className="mt-2 line-clamp-2 text-[11px] leading-relaxed text-zinc-400">
            {card.generatedThumbnailNote}
          </p>
        )}

        {thumbnailError && (
          <div
            role="alert"
            className="mt-2.5 flex items-start justify-between gap-2 rounded-lg border border-rose-500/40 bg-rose-950/35 px-2.5 py-2 text-[11px] text-rose-200"
          >
            <div className="flex items-start gap-1.5 min-w-0">
              <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-rose-400" />
              <span className="break-words">{thumbnailError}</span>
            </div>
            {onDismissError && (
              <button
                type="button"
                onClick={() => onDismissError(card.id)}
                aria-label={`Dismiss thumbnail error for ${card.title}`}
                className="shrink-0 text-rose-300/80 hover:text-rose-100"
              >
                ✕
              </button>
            )}
          </div>
        )}

        <div className="mt-3.5 flex items-start justify-between gap-2">
          <div className="min-w-0 flex-1">
            <h3 className="truncate text-base font-semibold tracking-tight text-zinc-100">
              {card.title}
            </h3>
            {card.blueprint.blueprint_name &&
              card.blueprint.blueprint_name !== card.title && (
                <p className="mt-0.5 truncate font-mono text-xs text-zinc-500">
                  {card.blueprint.blueprint_name}
                </p>
              )}
          </div>

          <button
            type="button"
            onClick={() => onRequestDelete(card)}
            aria-label={`Delete ${card.title}`}
            title={`Delete ${card.title}`}
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md border border-transparent text-sm text-zinc-500 transition-colors hover:border-rose-500/30 hover:bg-rose-950/40 hover:text-rose-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-400"
          >
            ✕
          </button>
        </div>

        {/* Unboxed #tags metadata */}
        <div className="mt-2 min-h-[20px]">
          {card.tags.length > 0 ? (
            <p className="flex flex-wrap items-center gap-x-2.5 gap-y-1 font-mono text-xs text-zinc-400">
              {card.tags.map((tag) => (
                <span key={tag}>#{tag}</span>
              ))}
            </p>
          ) : (
            <p className="font-mono text-xs text-zinc-600">untagged</p>
          )}
        </div>
      </div>

      <div className="mt-4 space-y-2 border-t border-zinc-800/80 pt-3.5">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => onGenerateThumbnail(card)}
            disabled={isGenerating}
            aria-label={`${card.generatedThumbnail ? 'Regenerate' : 'Generate'} thumbnail for ${card.title}`}
            className="inline-flex min-h-9 flex-1 items-center justify-center gap-1.5 rounded-lg border border-indigo-500/40 bg-indigo-950/45 px-3 py-1.5 text-xs font-medium text-indigo-200 transition-colors hover:bg-indigo-900/55 disabled:cursor-not-allowed disabled:opacity-60 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-400"
          >
            {isGenerating ? (
              <>
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                Generating GIF...
              </>
            ) : (
              <>
                <Sparkles className="h-3.5 w-3.5" />
                {card.generatedThumbnail ? 'Regenerate Thumbnail' : 'Generate Thumbnail'}
              </>
            )}
          </button>

          {card.generatedThumbnail && (
            <button
              type="button"
              onClick={handleDownloadGif}
              aria-label={`Download GIF thumbnail for ${card.title}`}
              title="Download animated GIF"
              className="inline-flex min-h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-zinc-800 bg-zinc-950 text-zinc-300 transition-colors hover:border-zinc-700 hover:bg-zinc-900 hover:text-zinc-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-400"
            >
              <Download className="h-3.5 w-3.5" />
            </button>
          )}
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleCopy}
            className={`inline-flex min-h-9 flex-1 items-center justify-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-400 ${
              copied
                ? 'border-emerald-500/50 bg-emerald-950/60 text-emerald-300'
                : 'border-zinc-700 bg-zinc-900 text-zinc-200 hover:border-zinc-600 hover:bg-zinc-800'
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

          <button
            type="button"
            onClick={() => onView(card)}
            aria-label={`View ${card.title}`}
            className="inline-flex min-h-9 items-center justify-center gap-1.5 rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-1.5 text-xs font-medium text-zinc-300 transition-colors hover:border-zinc-700 hover:bg-zinc-900 hover:text-zinc-100 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-400"
          >
            <Eye className="h-3.5 w-3.5" />
            View
          </button>
        </div>
      </div>
    </article>
  );
}
