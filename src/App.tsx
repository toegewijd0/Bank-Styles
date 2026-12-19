import { useEffect, useMemo, useRef, useState, type ChangeEvent } from 'react';
import { BookOpen, Download, Upload, Search, Film } from 'lucide-react';
import { STARTER_STYLES } from './constants/prompts';
import {
  parseImportedBank,
  serializeBankExport,
} from './utils/blueprintAnalyzer';
import { AddStylePanel } from './components/AddStylePanel';
import { StyleCardItem } from './components/StyleCardItem';
import { BlueprintModal } from './components/BlueprintModal';
import { PromptsModal } from './components/PromptsModal';
import { ConfirmDeleteModal } from './components/ConfirmDeleteModal';
import { renderThumbnailGif } from './utils/gifRenderer';
import type { AiThumbnailSpec, StyleCard } from './types/blueprint';

const STORAGE_KEY = 'editing_style_bank_v1';

function loadInitialStyles(): StyleCard[] {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (raw === null) {
      return STARTER_STYLES;
    }
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) {
      return parsed as StyleCard[];
    }
    return STARTER_STYLES;
  } catch {
    return STARTER_STYLES;
  }
}

async function copyToClipboard(text: string): Promise<boolean> {
  try {
    if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // Fallback below
  }

  try {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.setAttribute('readonly', '');
    ta.style.position = 'fixed';
    ta.style.top = '0';
    ta.style.left = '-9999px';
    document.body.appendChild(ta);
    ta.focus({ preventScroll: true });
    ta.select();
    const ok = document.execCommand('copy');
    document.body.removeChild(ta);
    return ok;
  } catch {
    return false;
  }
}

export default function App() {
  const [styles, setStyles] = useState<StyleCard[]>(() => loadInitialStyles());
  const [searchQuery, setSearchQuery] = useState('');
  const [activeTag, setActiveTag] = useState<string>('all');
  const [viewingCard, setViewingCard] = useState<StyleCard | null>(null);
  const [deletingCard, setDeletingCard] = useState<StyleCard | null>(null);
  const [promptsOpen, setPromptsOpen] = useState(false);
  const [bankNotice, setBankNotice] = useState<{
    type: 'success' | 'error';
    message: string;
  } | null>(null);
  const [generatingIds, setGeneratingIds] = useState<Record<string, boolean>>({});
  const [thumbnailErrors, setThumbnailErrors] = useState<Record<string, string>>({});

  const importInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(styles));
    } catch {
      // Ignore quota errors cleanly
    }
  }, [styles]);

  const allTags = useMemo(() => {
    const counts = new Map<string, number>();
    for (const card of styles) {
      for (const tag of card.tags) {
        counts.set(tag, (counts.get(tag) ?? 0) + 1);
      }
    }
    return Array.from(counts.entries())
      .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
      .map(([tag]) => tag);
  }, [styles]);

  const filteredStyles = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return styles.filter((card) => {
      if (activeTag !== 'all' && !card.tags.includes(activeTag)) {
        return false;
      }
      if (!q) return true;
      const inTitle = card.title.toLowerCase().includes(q);
      const inBlueprintName = (card.blueprint.blueprint_name ?? '')
        .toLowerCase()
        .includes(q);
      const inTags = card.tags.some((t) => t.toLowerCase().includes(q));
      return inTitle || inBlueprintName || inTags;
    });
  }, [styles, searchQuery, activeTag]);

  const handleSaveNewStyle = (newCard: StyleCard) => {
    setStyles((prev) => [newCard, ...prev]);
    setActiveTag('all');
  };

  const handleSaveEditedStyle = (updated: StyleCard) => {
    setStyles((prev) => prev.map((c) => (c.id === updated.id ? updated : c)));
    setViewingCard(updated);
  };

  const handleConfirmDelete = (id: string) => {
    setStyles((prev) => prev.filter((c) => c.id !== id));
    setDeletingCard(null);
    if (viewingCard?.id === id) {
      setViewingCard(null);
    }
  };

  const handleGenerateThumbnail = async (card: StyleCard) => {
    setGeneratingIds((prev) => ({ ...prev, [card.id]: true }));
    setThumbnailErrors((prev) => {
      const next = { ...prev };
      delete next[card.id];
      return next;
    });

    try {
      const res = await fetch('/api/styles/generate-thumbnail', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: card.title,
          tags: card.tags,
          blueprint: card.blueprint,
        }),
      });

      const payload = (await res.json()) as {
        ok?: boolean;
        spec?: AiThumbnailSpec;
        error?: string;
      };

      if (!res.ok || !payload.spec) {
        throw new Error(payload.error || `Request failed (${res.status})`);
      }

      const gifDataUrl = renderThumbnailGif(payload.spec);
      const now = new Date().toISOString();

      setStyles((prev) =>
        prev.map((item) =>
          item.id === card.id
            ? {
                ...item,
                generatedThumbnail: gifDataUrl,
                generatedThumbnailNote: payload.spec?.styleNote,
                generatedThumbnailAt: now,
                thumbnailViewMode: 'gif',
                updatedAt: now,
              }
            : item
        )
      );
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Could not generate thumbnail.';
      setThumbnailErrors((prev) => ({ ...prev, [card.id]: msg }));
    } finally {
      setGeneratingIds((prev) => {
        const next = { ...prev };
        delete next[card.id];
        return next;
      });
    }
  };

  const handleToggleThumbnailMode = (cardId: string) => {
    setStyles((prev) =>
      prev.map((item) =>
        item.id === cardId
          ? {
              ...item,
              thumbnailViewMode: item.thumbnailViewMode === 'hud' ? 'gif' : 'hud',
            }
          : item
      )
    );
  };

  const handleDismissThumbnailError = (cardId: string) => {
    setThumbnailErrors((prev) => {
      const next = { ...prev };
      delete next[cardId];
      return next;
    });
  };

  const handleExportBank = () => {
    const json = serializeBankExport(styles);
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `editing-style-bank-${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    setBankNotice({
      type: 'success',
      message: `Exported ${styles.length} ${styles.length === 1 ? 'style' : 'styles'} to JSON.`,
    });
  };

  const handleImportFile = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    try {
      const text = await file.text();
      const result = parseImportedBank(text);
      if (!result.ok) {
        setBankNotice({ type: 'error', message: result.error });
        return;
      }

      setStyles((prev) => {
        const existingIds = new Set(prev.map((c) => c.id));
        const deduped = result.cards.map((card, idx) =>
          existingIds.has(card.id)
            ? { ...card, id: `${card.id}-${Date.now()}-${idx}` }
            : card
        );
        return [...deduped, ...prev];
      });

      setBankNotice({
        type: 'success',
        message: `Imported ${result.cards.length} ${result.cards.length === 1 ? 'style' : 'styles'} into the bank.`,
      });
    } catch {
      setBankNotice({
        type: 'error',
        message: 'Could not read the selected file.',
      });
    }
  };

  useEffect(() => {
    if (!bankNotice) return;
    const timer = window.setTimeout(() => setBankNotice(null), 3500);
    return () => window.clearTimeout(timer);
  }, [bankNotice]);

  return (
    <div className="min-h-screen bg-[#09090b] text-zinc-100">
      {/* Top Bar */}
      <header className="border-b border-zinc-800/80 bg-[#09090b]/95 sm:sticky sm:top-0 sm:z-30 sm:backdrop-blur-sm">
        <div className="mx-auto flex max-w-[1360px] flex-col gap-3 px-4 py-3.5 sm:flex-row sm:items-center sm:justify-between sm:gap-6 sm:px-6 lg:px-8">
          <div className="flex items-center gap-2.5 shrink-0">
            <Film className="h-5 w-5 text-indigo-400" aria-hidden="true" />
            <h1 className="text-base font-bold tracking-tight text-zinc-100 sm:text-lg whitespace-nowrap shrink-0">
              Editing Style Bank
            </h1>
          </div>

          <div className="flex flex-wrap items-center gap-2 sm:justify-end sm:gap-2.5">
            <button
              type="button"
              onClick={() => setPromptsOpen(true)}
              className="inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-indigo-500/40 bg-indigo-950/40 px-3.5 py-1.5 text-xs font-medium text-indigo-200 transition-colors hover:bg-indigo-900/50 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-400"
            >
              <BookOpen className="h-3.5 w-3.5" />
              Studio Prompts
            </button>

            <input
              ref={importInputRef}
              type="file"
              accept=".json,application/json"
              onChange={handleImportFile}
              tabIndex={-1}
              aria-hidden="true"
              className="hidden"
            />
            <button
              type="button"
              onClick={() => importInputRef.current?.click()}
              className="inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-zinc-800 bg-zinc-900 px-3 py-1.5 text-xs font-medium text-zinc-200 transition-colors hover:border-zinc-700 hover:bg-zinc-800 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-400"
            >
              <Upload className="h-3.5 w-3.5" />
              Import Bank
            </button>

            <button
              type="button"
              onClick={handleExportBank}
              className="inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-zinc-800 bg-zinc-900 px-3 py-1.5 text-xs font-medium text-zinc-200 transition-colors hover:border-zinc-700 hover:bg-zinc-800 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-400"
            >
              <Download className="h-3.5 w-3.5" />
              Export Bank (.json)
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-[1360px] space-y-8 px-4 py-6 sm:px-6 lg:px-8">
        {bankNotice && (
          <div
            role="status"
            className={`flex items-center justify-between rounded-lg border px-4 py-2.5 text-xs font-medium ${
              bankNotice.type === 'success'
                ? 'border-emerald-500/40 bg-emerald-950/35 text-emerald-200'
                : 'border-rose-500/40 bg-rose-950/35 text-rose-200'
            }`}
          >
            <span>{bankNotice.message}</span>
            <button
              type="button"
              onClick={() => setBankNotice(null)}
              aria-label="Dismiss notification"
              className="ml-4 text-zinc-400 hover:text-zinc-100"
            >
              ✕
            </button>
          </div>
        )}

        {/* Add New Style Window */}
        <AddStylePanel onSaveStyle={handleSaveNewStyle} />

        {/* Style Library Grid Section */}
        <section aria-labelledby="library-heading" className="space-y-4">
          <div className="flex flex-col gap-3 border-b border-zinc-800/80 pb-4 md:flex-row md:items-center md:justify-between">
            <div className="flex items-baseline gap-3">
              <h2
                id="library-heading"
                className="text-base font-semibold tracking-tight text-zinc-100"
              >
                Blueprint Library
              </h2>
              <span
                data-testid="style-count"
                className="font-mono text-xs tabular-nums text-zinc-400"
              >
                {filteredStyles.length} of {styles.length}{' '}
                {styles.length === 1 ? 'style' : 'styles'}
              </span>
            </div>

            <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center">
              <div className="relative">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-zinc-500" />
                <input
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search styles or #tags..."
                  aria-label="Search styles or tags"
                  className="w-full rounded-lg border border-zinc-800 bg-[#111114] py-2 pl-8 pr-3 text-xs text-zinc-100 placeholder:text-zinc-500 focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500 sm:w-64"
                />
              </div>
            </div>
          </div>

          {/* Interactive Tag Filter Controls */}
          {allTags.length > 0 && (
            <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Filter by tag">
              <button
                type="button"
                onClick={() => setActiveTag('all')}
                className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                  activeTag === 'all'
                    ? 'bg-indigo-600 text-white'
                    : 'bg-zinc-900 text-zinc-400 hover:bg-zinc-800 hover:text-zinc-200'
                }`}
              >
                All
              </button>
              {allTags.map((tag) => (
                <button
                  key={tag}
                  type="button"
                  onClick={() => setActiveTag(tag === activeTag ? 'all' : tag)}
                  className={`rounded-md px-2.5 py-1 font-mono text-xs transition-colors whitespace-nowrap shrink-0 ${
                    activeTag === tag
                      ? 'bg-indigo-600 text-white'
                      : 'bg-zinc-900 text-zinc-400 hover:bg-zinc-800 hover:text-zinc-200'
                  }`}
                >
                  #{tag}
                </button>
              ))}
            </div>
          )}

          {filteredStyles.length === 0 ? (
            <div className="rounded-xl border border-dashed border-zinc-800 bg-[#111114]/60 px-6 py-12 text-center">
              <p className="text-sm font-medium text-zinc-300">
                {styles.length === 0
                  ? 'Your Editing Style Bank is empty.'
                  : 'No style blueprints match the current filter.'}
              </p>
              <p className="mt-1 text-xs text-zinc-500">
                {styles.length === 0
                  ? 'Paste a Style Blueprint JSON in the Add New Style window above to generate your first card.'
                  : 'Clear your search query or switch back to all tags.'}
              </p>
              {styles.length > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    setSearchQuery('');
                    setActiveTag('all');
                  }}
                  className="mt-4 rounded-lg border border-zinc-700 bg-zinc-900 px-3.5 py-2 text-xs font-medium text-zinc-200 hover:bg-zinc-800"
                >
                  Reset Filters
                </button>
              )}
            </div>
          ) : (
            <div
              data-testid="style-grid"
              className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3"
            >
              {filteredStyles.map((card) => (
                <StyleCardItem
                  key={card.id}
                  card={card}
                  onView={setViewingCard}
                  onRequestDelete={setDeletingCard}
                  onCopyText={copyToClipboard}
                  onGenerateThumbnail={handleGenerateThumbnail}
                  onToggleThumbnailMode={handleToggleThumbnailMode}
                  isGenerating={Boolean(generatingIds[card.id])}
                  thumbnailError={thumbnailErrors[card.id] ?? null}
                  onDismissError={handleDismissThumbnailError}
                />
              ))}
            </div>
          )}
        </section>
      </main>

      <BlueprintModal
        card={viewingCard}
        onClose={() => setViewingCard(null)}
        onSaveEdit={handleSaveEditedStyle}
        onCopyText={copyToClipboard}
      />

      <PromptsModal
        open={promptsOpen}
        onClose={() => setPromptsOpen(false)}
        onCopyText={copyToClipboard}
      />

      <ConfirmDeleteModal
        card={deletingCard}
        onCancel={() => setDeletingCard(null)}
        onConfirm={handleConfirmDelete}
      />
    </div>
  );
}
