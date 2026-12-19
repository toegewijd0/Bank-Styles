import type { CSSProperties } from 'react';
import { analyzeBlueprintForThumbnail } from '../utils/blueprintAnalyzer';
import type { StyleBlueprint } from '../types/blueprint';

interface AnimatedThumbnailProps {
  title: string;
  blueprint: StyleBlueprint;
  generatedThumbnail?: string;
  thumbnailViewMode?: 'gif' | 'hud';
  isGenerating?: boolean;
  onToggleViewMode?: () => void;
}

const ACCENT_SURFACE: Record<'indigo' | 'emerald' | 'amber' | 'rose', string> = {
  indigo: 'from-indigo-950/90 via-zinc-900 to-zinc-950',
  emerald: 'from-emerald-950/80 via-zinc-900 to-zinc-950',
  amber: 'from-amber-950/75 via-zinc-900 to-zinc-950',
  rose: 'from-rose-950/80 via-zinc-900 to-zinc-950',
};

const ACCENT_RING: Record<'indigo' | 'emerald' | 'amber' | 'rose', string> = {
  indigo: 'border-indigo-500/35 text-indigo-300',
  emerald: 'border-emerald-500/35 text-emerald-300',
  amber: 'border-amber-500/35 text-amber-300',
  rose: 'border-rose-500/35 text-rose-300',
};

export function AnimatedThumbnail({
  title,
  blueprint,
  generatedThumbnail,
  thumbnailViewMode = 'gif',
  isGenerating = false,
  onToggleViewMode,
}: AnimatedThumbnailProps) {
  const analysis = analyzeBlueprintForThumbnail(blueprint);
  const styleVar = { '--cadence': `${analysis.cadenceDurationSec}s` } as CSSProperties;

  const cutLabel =
    analysis.cutIntervalSec !== null ? `${analysis.cutIntervalSec}s avg cut` : 'Dynamic pacing';

  const showingGif = Boolean(generatedThumbnail) && thumbnailViewMode !== 'hud';

  return (
    <div
      style={styleVar}
      data-testid="animated-thumbnail"
      className={`relative aspect-video w-full overflow-hidden rounded-lg border border-zinc-800 bg-gradient-to-br ${ACCENT_SURFACE[analysis.accentHue]} select-none`}
    >
      {showingGif && generatedThumbnail ? (
        <img
          src={generatedThumbnail}
          alt={`${title} AI style thumbnail`}
          data-testid="generated-thumbnail-img"
          referrerPolicy="no-referrer"
          className="h-full w-full object-cover"
        />
      ) : (
        <>
      {/* Subtle NLE monitor frame grid */}
      <div
        className="pointer-events-none absolute inset-0 opacity-20"
        style={{
          backgroundImage:
            'linear-gradient(to right, rgba(255,255,255,0.06) 1px, transparent 1px), linear-gradient(to bottom, rgba(255,255,255,0.06) 1px, transparent 1px)',
          backgroundSize: '28px 28px',
        }}
      />

      {/* Animated scene core: responds to Punch-Zoom & Whip/Blur signatures */}
      <div
        className={`absolute inset-0 flex items-center justify-center pb-9 ${
          analysis.hasPunchZoom ? 'anim-punch-zoom' : ''
        }`}
      >
        <div
          className={`relative flex h-24 w-40 items-center justify-center rounded border border-zinc-700/60 bg-zinc-900/70 shadow-inner ${
            analysis.hasWhipBlur ? 'anim-whip-pan' : ''
          }`}
        >
          {/* Subject framing reticle */}
          <div className="h-10 w-10 rounded-full border border-zinc-500/40 bg-zinc-800/80" />
          <div className="pointer-events-none absolute inset-2 border border-dashed border-zinc-600/35" />

          {/* Kinetic Typography overlay inside preview */}
          {analysis.hasKineticText && (
            <div className="anim-kinetic-pop absolute bottom-2 left-2 right-2 rounded bg-indigo-500/90 px-2 py-0.5 text-center font-mono text-[10px] font-semibold tracking-tight text-white shadow-sm">
              KEY PHRASE
            </div>
          )}
        </div>
      </div>

      {/* Beat Flash & Chromatic Aberration layers */}
      {analysis.hasBeatFlash && (
        <>
          <div className="anim-beat-flash pointer-events-none absolute inset-0 bg-white/35 mix-blend-overlay" />
          <div className="anim-chromatic pointer-events-none absolute inset-0 border-2 border-rose-500/45 mix-blend-screen" />
        </>
      )}

      {/* Contrast scrim for legible HUD overlays */}
      <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/85 via-black/15 to-black/60" />

      {/* Top HUD row: Styled title badge + Cut cadence timing */}
      <div className="relative z-10 flex items-center justify-between gap-2 px-3 pt-2.5">
        <span
          className={`max-w-[60%] truncate rounded border bg-zinc-950/85 px-2 py-0.5 text-[11px] font-medium ${ACCENT_RING[analysis.accentHue]}`}
          title={title}
        >
          {title}
        </span>
        <span className="shrink-0 rounded border border-zinc-700/70 bg-zinc-950/85 px-1.5 py-0.5 font-mono text-[10px] tabular-nums text-zinc-300">
          {cutLabel}
        </span>
      </div>

      {/* Bottom HUD row: Effect badges & VFX/Transition counts */}
      <div className="absolute inset-x-0 bottom-0 z-10 flex flex-col gap-1.5 px-3 pb-2.5">
        {analysis.badges.length > 0 && (
          <div className="flex flex-wrap items-center gap-1">
            {analysis.badges.map((badge) => (
              <span
                key={badge}
                className="rounded border border-zinc-700/80 bg-zinc-950/85 px-1.5 py-0.5 font-mono text-[10px] font-medium text-zinc-200 whitespace-nowrap"
              >
                {badge}
              </span>
            ))}
          </div>
        )}

        <div className="flex items-center justify-between gap-2 font-mono text-[10px] tabular-nums text-zinc-400">
          <span>
            {analysis.vfxCount} VFX · {analysis.transitionCount}{' '}
            {analysis.transitionCount === 1 ? 'Transition' : 'Transitions'}
          </span>
          <span className="text-emerald-400/90">
            {blueprint.topic_grouping_rules?.merge_related_segments ? 'Topic Merge' : 'Linear Cut'}
          </span>
        </div>

        {/* Miniature timeline playhead bar */}
        <div className="relative h-1 w-full overflow-hidden rounded-full bg-zinc-800/90">
          <div className="anim-playhead absolute inset-y-0 left-0 w-1/3 rounded-full bg-gradient-to-r from-indigo-500 to-emerald-400" />
        </div>
      </div>
        </>
      )}

      {generatedThumbnail && onToggleViewMode && !isGenerating && (
        <button
          type="button"
          onClick={onToggleViewMode}
          aria-label={showingGif ? `Switch ${title} to Live HUD` : `Switch ${title} to AI GIF`}
          className="absolute right-2.5 top-2.5 z-20 rounded border border-zinc-700/80 bg-zinc-950/90 px-2 py-0.5 font-mono text-[10px] font-medium text-zinc-200 transition-colors hover:border-indigo-400/60 hover:text-indigo-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-400"
        >
          {showingGif ? 'View HUD' : 'View AI GIF'}
        </button>
      )}

      {isGenerating && (
        <div
          role="status"
          aria-live="polite"
          className="absolute inset-0 z-30 flex flex-col items-center justify-center gap-2 bg-zinc-950/80 backdrop-blur-[2px]"
        >
          <div className="h-6 w-6 animate-spin rounded-full border-2 border-indigo-400 border-t-transparent" />
          <span className="font-mono text-[11px] font-medium text-indigo-200">
            Rendering AI Thumbnail GIF...
          </span>
        </div>
      )}
    </div>
  );
}
