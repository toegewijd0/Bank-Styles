import type { AiThumbnailSpec, ThumbnailMotif, ThumbnailSceneFrame } from '../types/blueprint.ts';
import { encodeRgbaFramesToGifDataUrl } from './gifEncoder.ts';

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}

function drawMotif(
  ctx: CanvasRenderingContext2D,
  motif: ThumbnailMotif,
  spec: AiThumbnailSpec,
  scene: ThumbnailSceneFrame,
  localT: number,
  w: number,
  h: number
) {
  const cx = w / 2;
  const cy = h / 2 - 4;
  const { accent, secondary, text } = spec.palette;

  if (motif === 'triptych_panels' || spec.visualMode === 'triptych_stack') {
    const panelW = w * 0.68;
    const panelH = 38;
    const gap = 6;
    const startY = cy - (panelH * 3 + gap * 2) / 2;
    const colors = [accent, '#d4d4d8', secondary];
    for (let i = 0; i < 3; i++) {
      const y = startY + i * (panelH + gap);
      const slide = Math.sin(localT * Math.PI * 2 + i * 1.1) * 6;
      ctx.save();
      ctx.fillStyle = 'rgba(12, 12, 16, 0.72)';
      drawRoundedRect(ctx, cx - panelW / 2 + slide, y, panelW, panelH, 4);
      ctx.fill();
      ctx.strokeStyle = colors[i];
      ctx.lineWidth = 1.5;
      ctx.stroke();

      // Inner framing bar
      ctx.fillStyle = colors[i];
      ctx.globalAlpha = 0.28 + 0.12 * Math.sin(localT * Math.PI + i);
      ctx.fillRect(cx - panelW / 2 + slide + 6, y + 8, panelW * (0.35 + i * 0.15), panelH - 16);
      ctx.restore();
    }
    return;
  }

  if (motif === 'waveform_bars') {
    const bars = 18;
    const barW = 7;
    const gap = 4;
    const totalW = bars * (barW + gap) - gap;
    const startX = cx - totalW / 2;
    for (let i = 0; i < bars; i++) {
      const amp = 14 + Math.abs(Math.sin(localT * Math.PI * 3 + i * 0.65)) * 54;
      ctx.fillStyle = i % 3 === 0 ? accent : secondary;
      drawRoundedRect(ctx, startX + i * (barW + gap), cy - amp / 2, barW, amp, 3);
      ctx.fill();
    }
    return;
  }

  if (motif === 'aperture_lens') {
    ctx.save();
    for (let ring = 0; ring < 3; ring++) {
      ctx.beginPath();
      ctx.arc(cx, cy, 22 + ring * 18 + localT * 6, 0, Math.PI * 2);
      ctx.strokeStyle = ring === 0 ? accent : ring === 1 ? secondary : 'rgba(255,255,255,0.22)';
      ctx.lineWidth = ring === 0 ? 2.5 : 1.5;
      ctx.stroke();
    }
    ctx.beginPath();
    ctx.moveTo(cx - 56, cy);
    ctx.lineTo(cx + 56, cy);
    ctx.moveTo(cx, cy - 56);
    ctx.lineTo(cx, cy + 56);
    ctx.strokeStyle = 'rgba(255,255,255,0.18)';
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.restore();
    return;
  }

  if (motif === 'timeline_cuts') {
    const trackW = w * 0.74;
    const startX = cx - trackW / 2;
    const rowY = [cy - 28, cy - 4, cy + 20];
    const segColors = [accent, secondary, text];
    for (let r = 0; r < 3; r++) {
      ctx.fillStyle = 'rgba(255,255,255,0.08)';
      drawRoundedRect(ctx, startX, rowY[r], trackW, 14, 3);
      ctx.fill();
      let x = startX + 4;
      for (let k = 0; k < 4; k++) {
        const segW = 28 + ((k * 19 + r * 13) % 34);
        if (x + segW > startX + trackW - 4) break;
        ctx.fillStyle = segColors[(r + k) % 3];
        ctx.globalAlpha = 0.78;
        drawRoundedRect(ctx, x, rowY[r] + 2, segW, 10, 2);
        ctx.fill();
        x += segW + 5;
      }
      ctx.globalAlpha = 1;
    }
    // Moving playhead
    const playX = startX + ((localT * 1.15) % 1) * trackW;
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(playX, cy - 38);
    ctx.lineTo(playX, cy + 44);
    ctx.stroke();
    return;
  }

  if (motif === 'kinetic_type') {
    const popScale = 0.92 + 0.14 * Math.sin(Math.min(1, localT * 1.8) * (Math.PI / 2));
    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(popScale, popScale);
    ctx.fillStyle = accent;
    drawRoundedRect(ctx, -110, -24, 220, 48, 6);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.font = '700 18px "Plus Jakarta Sans", system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(scene.label.slice(0, 18), 0, 0);
    ctx.restore();
    return;
  }

  // Default: speaker_silhouette framing card
  ctx.save();
  ctx.fillStyle = 'rgba(18, 20, 28, 0.72)';
  drawRoundedRect(ctx, cx - 78, cy - 54, 156, 108, 8);
  ctx.fill();
  ctx.strokeStyle = accent;
  ctx.lineWidth = 1.5;
  ctx.stroke();

  ctx.fillStyle = 'rgba(255,255,255,0.16)';
  ctx.beginPath();
  ctx.arc(cx, cy - 16, 18, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(cx, cy + 38, 34, Math.PI, 0);
  ctx.fill();
  ctx.restore();
}

export function renderThumbnailGif(spec: AiThumbnailSpec, width = 384, height = 216): string {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) {
    throw new Error('Canvas 2D context is unavailable in this browser.');
  }

  const totalFrames = 24;
  const framesPerScene = totalFrames / 3; // 8 frames per scene
  const delayMs = Math.max(55, Math.min(160, Math.round((spec.pacingSec * 1000) / totalFrames)));
  const rgbaFrames: Uint8ClampedArray[] = [];

  for (let f = 0; f < totalFrames; f++) {
    const sceneIdx = Math.min(2, Math.floor(f / framesPerScene));
    const scene = spec.sceneFrames[sceneIdx];
    const localFrame = f - sceneIdx * framesPerScene;
    const localT = localFrame / Math.max(1, framesPerScene - 1);

    // Clear + gradient backdrop
    const grad = ctx.createLinearGradient(0, 0, width, height);
    grad.addColorStop(0, spec.palette.bgStart);
    grad.addColorStop(1, spec.palette.bgEnd);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, width, height);

    // Subtle grid
    ctx.strokeStyle = 'rgba(255,255,255,0.05)';
    ctx.lineWidth = 1;
    for (let x = 0; x < width; x += 24) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, height);
      ctx.stroke();
    }
    for (let y = 0; y < height; y += 24) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(width, y);
      ctx.stroke();
    }

    // Camera zoom + whip-pan transition near cut boundary
    const easeOut = 1 - Math.pow(1 - localT, 3);
    const scale = scene.scaleFrom + (scene.scaleTo - scene.scaleFrom) * easeOut;
    let offsetX = 0;
    if (scene.transition === 'whip_pan' && localT > 0.72) {
      offsetX = Math.sin((localT - 0.72) * 14) * 34;
    }

    ctx.save();
    ctx.translate(width / 2 + offsetX, height / 2);
    ctx.scale(scale, scale);
    ctx.translate(-width / 2, -height / 2);

    drawMotif(ctx, scene.motif, spec, scene, localT, width, height);
    ctx.restore();

    // Chromatic aberration slice/border on impacts
    if (spec.fxFlags.chromaticAberration && (localFrame === 0 || localFrame === 1 || localFrame === 5)) {
      ctx.save();
      ctx.strokeStyle = 'rgba(244, 63, 94, 0.55)';
      ctx.lineWidth = 3;
      ctx.strokeRect(4, 2, width - 8, height - 4);
      ctx.strokeStyle = 'rgba(34, 211, 238, 0.45)';
      ctx.strokeRect(1, 4, width - 6, height - 6);
      ctx.restore();
    }

    // Glitch slice bar
    if ((spec.visualMode === 'split_glitch' || scene.transition === 'glitch_slice') && localFrame % 4 === 0) {
      ctx.fillStyle = spec.palette.accent;
      ctx.globalAlpha = 0.25;
      ctx.fillRect(0, (f * 37) % (height - 20), width, 10);
      ctx.globalAlpha = 1;
    }

    // Halftone dots or scanlines texture
    if (spec.fxFlags.halftone) {
      ctx.fillStyle = 'rgba(255,255,255,0.06)';
      for (let y = 6; y < height; y += 12) {
        for (let x = 6; x < width; x += 12) {
          ctx.fillRect(x, y, 2, 2);
        }
      }
    }
    if (spec.fxFlags.scanlines) {
      ctx.fillStyle = 'rgba(0,0,0,0.22)';
      for (let y = 0; y < height; y += 4) {
        ctx.fillRect(0, y, width, 1);
      }
    }

    // Beat flash / white transition impact
    if (
      (spec.fxFlags.beatFlash || scene.transition === 'flash_white') &&
      localFrame === 0
    ) {
      ctx.fillStyle = 'rgba(255,255,255,0.34)';
      ctx.fillRect(0, 0, width, height);
    }

    // Vignette & contrast scrim
    if (spec.fxFlags.vignette) {
      const vig = ctx.createRadialGradient(
        width / 2,
        height / 2,
        width * 0.25,
        width / 2,
        height / 2,
        width * 0.68
      );
      vig.addColorStop(0, 'rgba(0,0,0,0)');
      vig.addColorStop(1, 'rgba(0,0,0,0.58)');
      ctx.fillStyle = vig;
      ctx.fillRect(0, 0, width, height);
    }

    // Top bar: Scene cue label + scene dot indicator
    ctx.fillStyle = 'rgba(9, 9, 13, 0.72)';
    drawRoundedRect(ctx, 12, 10, 148, 22, 5);
    ctx.fill();
    ctx.strokeStyle = spec.palette.accent;
    ctx.lineWidth = 1;
    ctx.stroke();

    ctx.fillStyle = spec.palette.text;
    ctx.font = '600 10px "JetBrains Mono", monospace';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(scene.label.slice(0, 18), 20, 21);

    // Bottom overlay scrim & typography
    const botGrad = ctx.createLinearGradient(0, height - 76, 0, height);
    botGrad.addColorStop(0, 'rgba(0,0,0,0)');
    botGrad.addColorStop(1, 'rgba(0,0,0,0.86)');
    ctx.fillStyle = botGrad;
    ctx.fillRect(0, height - 76, width, 76);

    ctx.fillStyle = spec.palette.text;
    ctx.font = '700 16px "Plus Jakarta Sans", system-ui, sans-serif';
    ctx.fillText(spec.headline, 14, height - 34);

    ctx.fillStyle = spec.palette.secondary;
    ctx.font = '500 10px "JetBrains Mono", monospace';
    ctx.fillText(spec.sublabel, 14, height - 16);

    // Timeline progress bar
    const progress = (f + 1) / totalFrames;
    ctx.fillStyle = 'rgba(255,255,255,0.16)';
    ctx.fillRect(14, height - 6, width - 28, 2);
    ctx.fillStyle = spec.palette.accent;
    ctx.fillRect(14, height - 6, (width - 28) * progress, 2);

    // Subtle REC / AI corner frame ticks
    if (spec.fxFlags.cornerFrames) {
      ctx.strokeStyle = 'rgba(255,255,255,0.28)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(width - 26, 12);
      ctx.lineTo(width - 12, 12);
      ctx.lineTo(width - 12, 26);
      ctx.stroke();
    }

    rgbaFrames.push(ctx.getImageData(0, 0, width, height).data);
  }

  return encodeRgbaFramesToGifDataUrl(rgbaFrames, width, height, delayMs);
}
