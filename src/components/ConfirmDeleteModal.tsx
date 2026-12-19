import { useEffect } from 'react';
import type { StyleCard } from '../types/blueprint';

interface ConfirmDeleteModalProps {
  card: StyleCard | null;
  onCancel: () => void;
  onConfirm: (id: string) => void;
}

export function ConfirmDeleteModal({
  card,
  onCancel,
  onConfirm,
}: ConfirmDeleteModalProps) {
  useEffect(() => {
    if (!card) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onCancel();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [card, onCancel]);

  if (!card) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="confirm-delete-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget) onCancel();
      }}
    >
      <div className="w-full max-w-md rounded-xl border border-zinc-800 bg-[#111114] p-5 shadow-2xl">
        <h2
          id="confirm-delete-title"
          className="text-base font-semibold text-zinc-100"
        >
          Delete style blueprint?
        </h2>
        <p className="mt-2 text-sm text-zinc-400">
          Remove <span className="font-medium text-zinc-200">{card.title}</span> from your Editing Style Bank? This cannot be undone.
        </p>

        <div className="mt-5 flex items-center justify-end gap-2.5">
          <button
            type="button"
            onClick={onCancel}
            className="min-h-9 rounded-lg border border-zinc-800 bg-zinc-950 px-3.5 py-2 text-xs font-medium text-zinc-300 transition-colors hover:bg-zinc-900 whitespace-nowrap shrink-0"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={() => onConfirm(card.id)}
            className="min-h-9 rounded-lg bg-rose-600 px-3.5 py-2 text-xs font-medium text-white transition-colors hover:bg-rose-500 whitespace-nowrap shrink-0"
          >
            Delete Style
          </button>
        </div>
      </div>
    </div>
  );
}
