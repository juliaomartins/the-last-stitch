import * as THREE from 'three';
import type { PlateContent, PlateLine } from '../state/nightBoardText';

/**
 * Canvas painting for the Night Log's 3D letter board: brass letter blocks, the word's sockets and
 * the parchment plate. The game's own bundled fonts are used; nothing is fetched.
 */
export type LetterStyle = 'tile' | 'fixed' | 'solved' | 'empty';

const DISPLAY = "'Cinzel', Georgia, serif";
const SERIF = "'Cormorant Garamond', Georgia, serif";
const SANS = "'Inter', system-ui, sans-serif";

let fontsReady: Promise<void> | null = null;

/** Resolves once the board's fonts can be drawn with (or after a short wait, with fallbacks). */
export function boardFontsReady(): Promise<void> {
  if (fontsReady) return fontsReady;
  if (typeof document === 'undefined' || !('fonts' in document)) {
    fontsReady = Promise.resolve();
    return fontsReady;
  }
  const faces = [
    `700 64px ${DISPLAY}`,
    `600 32px ${DISPLAY}`,
    `600 32px ${SERIF}`,
    `italic 500 32px ${SERIF}`,
    `500 32px ${SANS}`,
    `600 32px ${SANS}`,
  ];
  const load = Promise.all(faces.map((f) => document.fonts.load(f))).then(
    () => undefined
  );
  const wait = new Promise<void>((resolve) => window.setTimeout(resolve, 1500));
  fontsReady = Promise.race([load, wait]).catch(() => undefined);
  return fontsReady;
}

function context2d(c: HTMLCanvasElement): CanvasRenderingContext2D {
  const ctx = c.getContext('2d');
  if (!ctx) throw new Error('2D canvas unavailable');
  return ctx;
}

function rng(seed: number) {
  let t = seed >>> 0;
  return () => {
    t += 0x6d2b79f5;
    let r = Math.imul(t ^ (t >>> 15), 1 | t);
    r ^= r + Math.imul(r ^ (r >>> 7), 61 | r);
    return ((r ^ (r >>> 14)) >>> 0) / 4294967296;
  };
}

const SOCKET_LETTER: Record<Exclude<LetterStyle, 'tile'>, string> = {
  fixed: '#e7bd62',
  solved: '#9af5bd',
  empty: '#000000',
};

function paintTile(ctx: CanvasRenderingContext2D, w: number, h: number, letter: string) {
  const g = ctx.createLinearGradient(0, 0, 0, h);
  g.addColorStop(0, '#dcb872');
  g.addColorStop(1, '#8a6833');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);
  ctx.lineWidth = 6;
  ctx.strokeStyle = 'rgba(255, 238, 196, 0.6)';
  ctx.strokeRect(3, 3, w - 6, h - 6);
  ctx.lineWidth = 3;
  ctx.strokeStyle = 'rgba(46, 28, 10, 0.55)';
  ctx.strokeRect(11, 11, w - 22, h - 22);
  ctx.fillStyle = '#2a1909';
  ctx.font = `700 ${Math.round(h * 0.6)}px ${DISPLAY}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(letter, w / 2, h * 0.54);
}

function paintSocket(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  letter: string | null,
  style: Exclude<LetterStyle, 'tile'>
) {
  const g = ctx.createLinearGradient(0, 0, 0, h);
  g.addColorStop(0, '#0d0a07');
  g.addColorStop(1, '#1f1810');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);
  ctx.lineWidth = 4;
  ctx.strokeStyle = 'rgba(201, 164, 100, 0.45)';
  ctx.strokeRect(2, 2, w - 4, h - 4);
  if (style === 'empty' || !letter) {
    ctx.fillStyle = 'rgba(239, 230, 214, 0.7)';
    ctx.fillRect(w * 0.2, h * 0.8, w * 0.6, 6);
    return;
  }
  ctx.fillStyle = SOCKET_LETTER[style];
  ctx.shadowColor = SOCKET_LETTER[style];
  ctx.shadowBlur = style === 'solved' ? 18 : 8;
  ctx.font = `700 ${Math.round(w * 0.66)}px ${DISPLAY}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(letter, w / 2, h * 0.53);
  ctx.shadowBlur = 0;
}

const letterCache = new Map<string, THREE.MeshStandardMaterial>();

/** The face of a letter block or a socket of the word. Cached: a night uses a handful of letters. */
export function letterMaterial(
  letter: string | null,
  style: LetterStyle
): THREE.MeshStandardMaterial {
  const key = `${style}:${letter ?? ''}`;
  const cached = letterCache.get(key);
  if (cached) return cached;
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = style === 'tile' ? 128 : 176;
  const ctx = context2d(c);
  if (style === 'tile') paintTile(ctx, c.width, c.height, letter ?? '');
  else paintSocket(ctx, c.width, c.height, letter, style);
  const map = new THREE.CanvasTexture(c);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 4;
  const material = new THREE.MeshStandardMaterial({
    map,
    emissiveMap: map,
    emissive: '#ffffff',
    emissiveIntensity:
      style === 'solved' ? 1.1 : style === 'fixed' ? 0.75 : style === 'tile' ? 0.35 : 0.4,
    roughness: style === 'tile' ? 0.45 : 0.8,
    metalness: style === 'tile' ? 0.3 : 0.05,
  });
  letterCache.set(key, material);
  return material;
}

// ---- The parchment plate --------------------------------------------------------------------

const TONE_COLOR: Record<PlateLine['tone'], string> = {
  ink: '#28180a',
  right: '#1d6a38',
  wrong: '#93241b',
  muted: '#5c4630',
  fact: '#3a2915',
};

type Laid = { text: string; font: string; color: string; size: number };

function fontFor(l: PlateLine, size: number): string {
  if (l.size === 'title') return `600 ${size}px ${SERIF}`;
  if (l.tone === 'fact') return `italic 500 ${size}px ${SERIF}`;
  if (l.size === 'small') return `500 ${size}px ${SANS}`;
  return `600 ${size}px ${SANS}`;
}

function wrap(ctx: CanvasRenderingContext2D, text: string, maxWidth: number): string[] {
  const words = text.split(' ');
  const out: string[] = [];
  let current = '';
  for (const word of words) {
    const next = current ? `${current} ${word}` : word;
    if (current && ctx.measureText(next).width > maxWidth) {
      out.push(current);
      current = word;
    } else {
      current = next;
    }
  }
  if (current) out.push(current);
  return out;
}

/**
 * Paints the plate on `canvas` (sized for the plate's on-screen size, so text stays crisp), and
 * shrinks the text until everything fits.
 */
export function paintPlate(
  canvas: HTMLCanvasElement,
  content: PlateContent,
  cssWidth: number
) {
  const ctx = context2d(canvas);
  const w = canvas.width;
  const h = canvas.height;
  const px = w / Math.max(1, cssWidth);

  const bg = ctx.createRadialGradient(w / 2, h / 2, h * 0.2, w / 2, h / 2, w * 0.7);
  bg.addColorStop(0, '#e6d5ad');
  bg.addColorStop(1, '#b4955f');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);
  const rand = rng(7);
  for (let i = 0; i < 900; i++) {
    const v = Math.floor(rand() * 120);
    ctx.fillStyle = `rgba(${v + 60},${v + 40},${v + 10},${0.08 * rand()})`;
    ctx.fillRect(rand() * w, rand() * h, 1 + rand() * 3 * px, 1 + rand() * 3 * px);
  }
  ctx.strokeStyle = 'rgba(92, 60, 24, 0.55)';
  ctx.lineWidth = 2 * px;
  ctx.strokeRect(6 * px, 6 * px, w - 12 * px, h - 12 * px);

  // Base sizes follow the plate's width on screen, within readable bounds: on a phone the prompt
  // is about 18 px and the other lines 11–14 px, until a long fact has to shrink to fit.
  const base = Math.min(24, Math.max(17, cssWidth / 20));
  const padX = 18 * px;
  const padY = 10 * px;
  const maxWidth = w - 2 * padX;

  let laid: Laid[] = [];
  let total = 0;
  for (let k = 1; k >= 0.6; k -= 0.05) {
    laid = [];
    const headerSize = Math.round(base * 0.66 * k * px);
    laid.push({
      text: content.header.toUpperCase(),
      font: `600 ${headerSize}px ${DISPLAY}`,
      color: '#6b4a22',
      size: headerSize,
    });
    for (const l of content.lines) {
      const size = Math.round(
        base * (l.size === 'title' ? 1.08 : l.size === 'small' ? 0.72 : 0.84) * k * px
      );
      const font = fontFor(l, size);
      ctx.font = font;
      for (const row of wrap(ctx, l.text, maxWidth))
        laid.push({ text: row, font, color: TONE_COLOR[l.tone], size });
    }
    total = laid.reduce((sum, r) => sum + r.size * 1.25, 0) + 6 * px;
    if (total <= h - 2 * padY) break;
  }

  let y = Math.max(padY, (h - total) / 2);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'top';
  laid.forEach((r, i) => {
    ctx.font = r.font;
    ctx.fillStyle = r.color;
    ctx.fillText(r.text, w / 2, y);
    y += r.size * 1.25 + (i === 0 ? 6 * px : 0);
  });
}
