"use client";

import { useEffect, useRef } from "react";
import { cn } from "@/lib/utils";
import { createFluid, type Fluid, fluidDensityAt, maxDensity, splatFluid, stepFluid } from "./asciiFluid";

const RAMP = " .:-=+*#%@";
/** Ramp for rendered art (the track frame sheets): no `-`/`=`, whose bars join across cells into ruled lines on flat faces. */
const RENDER_RAMP = " .:;+*x#%@";
const ACTIVE_FPS = 30;
const IDLE_FPS = 18;
const REVEAL_FADE_MS = 300;
/** Idle: a slow brightness wave plus a few glyphs briefly swapping to a neighbouring density. */
const WAVE_AMPLITUDE = 0.21;
const IDLE_SWAPS_PER_FRAME = 0.004;
const SWAP_MS = 700;
/** Idle breeze: every few seconds a faint smoke trail drifts across the art on its own. */
const BREEZE_EVERY_MS = [3400, 6000] as const;
const BREEZE_SPEED_PX_S = 520;
const BREEZE_AMOUNT = 0.14;
const BREEZE_RADIUS_PX = 14;
/** Pointer quiet time before the breeze resumes. */
const BREEZE_IDLE_MS = 2500;
/** Hover: the pointer stirs a coarse smoke simulation; where it passes over the art, glyphs switch to the smoke charset. */
const SMOKE_CHARSET = ["_", ">", "○"] as const;
const FLUID_CELL_PX = 8;
const SPLAT_RADIUS_PX = 16;
const SPLAT_RADIUS_MAX_PX = 36;
const SPLAT_AMOUNT = 0.22;
const SPLAT_FORCE = 0.35;
const SMOKE_THRESHOLD = 0.08;
const FLUID_OPTIONS = {
  diffusion: 1.5,
  diffusionIterations: 4,
  projectIterations: 10,
  velocityDissipation: 1.8,
  densityDissipation: 2.4,
} as const;
/** Light glyphs on a dark page: bright surfaces become dense ink, dark glass stays empty and reads as bands. */
const MIN_TONE = 0.12;
/** Dark surfaces (black cladding, glass) get a faint fill so solid volumes keep their silhouette. */
const DARK_FILL = ".";
const DARK_FILL_WEIGHT = 0.28;
/** Frame sheets for animated art hold this many frames per row. */
const FRAME_COLUMNS = 8;

interface Cell {
  glyph: string;
  /** 0–1 ink weight, drives opacity. */
  weight: number;
  /** 0–1 brightness of the source pixel. */
  tone: number;
  revealAt: number;
}

type Fit = "cover" | "contain";

/** Brightness range and edge cut-off of the first frame, reused by the others so the tone doesn't flicker. */
interface Norm {
  lo: number;
  hi: number;
  edgeThreshold: number;
}

interface Grid {
  cols: number;
  rows: number;
  charW: number;
  cellH: number;
  fontSize: number;
  cells: (Cell | null)[];
  norm: Norm;
}

/** Part of the image to convert: the whole picture, or one frame of a sheet. */
interface SourceRect {
  x: number;
  y: number;
  w: number;
  h: number;
}

/** Stable per-cell jitter, so every frame of an animation reveals each cell at the same moment. */
const cellNoise = (x: number, y: number) => (((x * 73856093) ^ (y * 19349663)) >>> 0) % 1000 / 1000;

/** Ramp steps of per-cell tone jitter for rendered art, so a flat face becomes a mix of glyphs rather than one repeated glyph. */
const DITHER_SPREAD = 1.6;

const edgeGlyph = (gx: number, gy: number) => {
  const angle = ((Math.atan2(-gy, gx) * 180) / Math.PI + 90 + 180) % 180;
  if (angle < 22.5 || angle >= 157.5) return "-";
  if (angle < 67.5) return "/";
  if (angle < 112.5) return "|";
  return "\\";
};

const percentile = (values: number[], p: number) => {
  if (!values.length) return 0;
  const sorted = [...values].sort((a, b) => a - b);
  return sorted[Math.min(sorted.length - 1, Math.floor((p / 100) * sorted.length))];
};

/**
 * Converts the photo into a character grid: sky is dropped, strong edges become
 * directional glyphs (- / | \) and the rest maps darkness onto a density ramp.
 */
function buildGrid(
  img: HTMLImageElement,
  src: SourceRect,
  width: number,
  height: number,
  ctx: CanvasRenderingContext2D,
  fontFamily: string,
  fit: Fit,
  anchorX: number,
  anchorY: number,
  keySky: boolean,
  minRows: number,
  revealSpeed: number,
  glyphPx: number,
  rendered: boolean,
  norm?: Norm,
): Grid {
  const preferred = width >= 810 ? glyphPx : glyphPx - 1;
  const fontSize = Math.max(3, Math.min(preferred, Math.floor(height / (minRows * 1.25))));
  ctx.font = `${fontSize}px ${fontFamily}`;
  const charW = ctx.measureText("M").width;
  const cellH = Math.round(fontSize * 1.25);
  const cols = Math.floor(width / charW);
  const rows = Math.floor(height / cellH);

  const sample = document.createElement("canvas");
  sample.width = cols;
  sample.height = rows;
  const sctx = sample.getContext("2d", { willReadFrequently: true });
  if (!sctx) return { cols, rows, charW, cellH, fontSize, cells: [], norm: { lo: 0, hi: 255, edgeThreshold: 0 } };
  sctx.imageSmoothingQuality = "high";
  const targetAspect = (cols * charW) / (rows * cellH);
  const imgAspect = src.w / src.h;
  let imgTop = 0;
  let imgRows = rows;
  if (fit === "cover") {
    const sw = imgAspect > targetAspect ? src.h * targetAspect : src.w;
    const sh = imgAspect > targetAspect ? src.h : src.w / targetAspect;
    sctx.drawImage(img, src.x + (src.w - sw) * anchorX, src.y + (src.h - sh) * anchorY, sw, sh, 0, 0, cols, rows);
  } else {
    const dw = imgAspect > targetAspect ? cols : (rows * cellH * imgAspect) / charW;
    imgRows = imgAspect > targetAspect ? (cols * charW) / imgAspect / cellH : rows;
    imgTop = (rows - imgRows) * anchorY;
    sctx.drawImage(img, src.x, src.y, src.w, src.h, (cols - dw) / 2, imgTop, dw, imgRows);
  }
  const { data } = sctx.getImageData(0, 0, cols, rows);

  const lum = new Float32Array(cols * rows);
  const ground = new Uint8Array(cols * rows);
  const inImage = new Uint8Array(cols * rows);
  for (let i = 0; i < cols * rows; i++) {
    const r = data[i * 4];
    const g = data[i * 4 + 1];
    const b = data[i * 4 + 2];
    const l = 0.2126 * r + 0.7152 * g + 0.0722 * b;
    const y = (Math.floor(i / cols) - imgTop) / imgRows;
    const outside = data[i * 4 + 3] < 128;
    inImage[i] = outside ? 0 : 1;
    const sky = outside || (keySky && ((b - r > 22 && b > 110) || (l > 215 && y < 0.5 && Math.abs(r - b) < 35)));
    lum[i] = l;
    ground[i] = sky ? 0 : 1;
  }

  const solid = [...lum].filter((_, i) => ground[i]);
  const lo = norm?.lo ?? percentile(solid, 3);
  const hi = norm?.hi ?? percentile(solid, 97);
  const lumAt = (x: number, y: number, fallback: number) => {
    const j = Math.min(rows - 1, Math.max(0, y)) * cols + Math.min(cols - 1, Math.max(0, x));
    return inImage[j] ? lum[j] : fallback;
  };
  const grads: number[] = [];
  const gxs = new Float32Array(cols * rows);
  const gys = new Float32Array(cols * rows);
  for (let y = 0; y < rows; y++) {
    for (let x = 0; x < cols; x++) {
      const i = y * cols + x;
      gxs[i] = (lumAt(x + 1, y, lum[i]) - lumAt(x - 1, y, lum[i])) / 2;
      gys[i] = (lumAt(x, y + 1, lum[i]) - lumAt(x, y - 1, lum[i])) / 2;
      if (ground[i]) grads.push(Math.hypot(gxs[i], gys[i]));
    }
  }
  const edgeThreshold = norm?.edgeThreshold ?? percentile(grads, 90);

  const cells: (Cell | null)[] = new Array(cols * rows).fill(null);
  for (let y = 0; y < rows; y++) {
    for (let x = 0; x < cols; x++) {
      const i = y * cols + x;
      if (!ground[i]) continue;
      const tone = Math.min(1, Math.max(0, (lum[i] - lo) / Math.max(1, hi - lo))) ** 1.3;
      const isEdge = Math.hypot(gxs[i], gys[i]) > edgeThreshold;
      const dark = !isEdge && tone < MIN_TONE;
      const ramp = rendered ? RENDER_RAMP : RAMP;
      const level = tone * (ramp.length - 1) + (rendered ? (cellNoise(y, x) - 0.5) * DITHER_SPREAD : 0);
      const glyph = isEdge ? edgeGlyph(gxs[i], gys[i]) : dark ? DARK_FILL : ramp[Math.min(ramp.length - 1, Math.max(1, Math.round(level)))];
      const revealAt = (150 + (x / cols) * 1100 + (y / rows) * 250 + cellNoise(x, y) * 450) / revealSpeed;
      cells[i] = { glyph, weight: isEdge ? 0.95 : dark ? DARK_FILL_WEIGHT : 0.35 + tone * 0.65, tone, revealAt };
    }
  }
  return { cols, rows, charW, cellH, fontSize, cells, norm: { lo, hi, edgeThreshold } };
}

export interface VenueAsciiProps {
  src: string;
  label: string;
  /** Glyph colour; ink weight is applied as opacity. */
  color: string;
  /** Without it the component fills its positioned parent and crops the photo to cover. */
  aspectRatio?: number;
  /** `cover` crops the photo to fill the box; `contain` shows all of it, centred horizontally. */
  fit?: Fit;
  /** `cover`: which part of the photo stays visible; `contain`: vertical placement. 0 = left/top, 1 = right/bottom. */
  anchorX?: number;
  anchorY?: number;
  /** Also drop blue and bright-grey pixels in the upper half, for photos whose sky wasn't cut out cleanly. */
  keySky?: boolean;
  /** Shrinks the glyphs (down to 3px) so short boxes still get at least this many rows. */
  minRows?: number;
  /** Multiplier on how fast the art writes itself in; 1 takes about two seconds. */
  revealSpeed?: number;
  /** Glyph size in px on boxes 810px and wider (1px less below). Below 6 the glyphs are drawn semibold so the thinner strokes keep the art's brightness. */
  glyphPx?: number;
  /** `src` is a sheet of this many equal frames, 8 per row, played as a loop. */
  frames?: number;
  /** Playback rate of `frames`. */
  fps?: number;
  className?: string;
}

/** ASCII rendering of a photo with a subtle idle shimmer; the pointer stirs a fluid "smoke" that re-draws the art it passes through. */
export function VenueAscii({
  src,
  label,
  color,
  aspectRatio,
  fit = "cover",
  anchorX = 0.5,
  anchorY = 1,
  keySky = false,
  minRows = 0,
  revealSpeed = 1,
  glyphPx = 6,
  frames = 1,
  fps = 12,
  className,
}: VenueAsciiProps) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const wrap = wrapRef.current;
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!wrap || !canvas || !ctx) return;

    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const img = new Image();
    img.decoding = "async";

    let grids: Grid[] = [];
    let grid: Grid | null = null;
    const animated = frames > 1;
    let fluid: Fluid | null = null;
    let pixelRatio = 1;
    let start = performance.now();
    let frame = 0;
    let lastDraw = 0;
    let visible = true;
    let disposed = false;
    const pointer = { x: 0, y: 0, time: 0, inside: false };
    const breeze = { x: 0, y: 0, dir: 1, until: 0, next: performance.now() + BREEZE_EVERY_MS[0] };
    const between = ([lo, hi]: readonly [number, number]) => lo + Math.random() * (hi - lo);

    /** Advances the idle breeze; returns true while a gust is crossing the art. */
    const blowBreeze = (now: number, dt: number) => {
      if (!grid || !fluid) return false;
      const width = grid.cols * grid.charW;
      const height = grid.rows * grid.cellH;
      if (now < breeze.until) {
        breeze.x += (breeze.dir * BREEZE_SPEED_PX_S * dt) / 1000;
        breeze.y += Math.sin(now * 0.004) * 0.6;
        const v = (breeze.dir * BREEZE_SPEED_PX_S * 0.35) / FLUID_CELL_PX;
        splatFluid(fluid, breeze.x / FLUID_CELL_PX, breeze.y / FLUID_CELL_PX, v, 0, BREEZE_RADIUS_PX / FLUID_CELL_PX, BREEZE_AMOUNT);
        return true;
      }
      if (now < breeze.next || now - pointer.time < BREEZE_IDLE_MS) return false;
      breeze.dir = Math.random() < 0.5 ? 1 : -1;
      breeze.x = breeze.dir > 0 ? width * Math.random() * 0.3 : width * (0.7 + Math.random() * 0.3);
      breeze.y = height * (0.35 + Math.random() * 0.55);
      breeze.until = now + between([900, 1800]);
      breeze.next = breeze.until + between(BREEZE_EVERY_MS);
      return true;
    };
    const swaps = new Map<number, { glyph: string; until: number }>();
    /** Every glyph pre-rendered once; copying bitmaps is far cheaper than ~36k fillText calls per frame. */
    let atlas: HTMLCanvasElement | null = null;
    let tileW = 0;
    let tileH = 0;
    const atlasIndex = new Map<string, number>();

    const buildAtlas = (charW: number, cellH: number, fontSize: number) => {
      const glyphs = [...new Set([...RAMP.slice(1), ...RENDER_RAMP.slice(1), "-", "/", "|", "\\", DARK_FILL, ...SMOKE_CHARSET])];
      tileW = Math.ceil(charW * pixelRatio) + 1;
      tileH = Math.ceil(cellH * pixelRatio);
      const sheet = document.createElement("canvas");
      sheet.width = tileW * glyphs.length;
      sheet.height = tileH;
      const sctx = sheet.getContext("2d");
      if (!sctx) return;
      sctx.font = `${glyphPx < 6 ? 600 : 400} ${fontSize * pixelRatio}px ${getComputedStyle(canvas).fontFamily}`;
      sctx.textBaseline = "top";
      sctx.fillStyle = color;
      atlasIndex.clear();
      glyphs.forEach((glyph, i) => {
        atlasIndex.set(glyph, i);
        sctx.fillText(glyph, i * tileW, 0);
      });
      atlas = sheet;
    };

    const layout = () => {
      if (!img.complete || !img.naturalWidth) return;
      const width = wrap.clientWidth;
      const height = wrap.clientHeight;
      const ratio = Math.min(window.devicePixelRatio || 1, 2);
      pixelRatio = ratio;
      canvas.width = Math.round(width * ratio);
      canvas.height = Math.round(height * ratio);
      canvas.style.width = `${canvas.width / ratio}px`;
      canvas.style.height = `${canvas.height / ratio}px`;
      ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
      const fontFamily = getComputedStyle(canvas).fontFamily;
      const frameW = img.naturalWidth / Math.min(frames, FRAME_COLUMNS);
      const frameH = img.naturalHeight / Math.ceil(frames / FRAME_COLUMNS);
      grids = [];
      for (let f = 0; f < frames; f++) {
        const rect = { x: (f % FRAME_COLUMNS) * frameW, y: Math.floor(f / FRAME_COLUMNS) * frameH, w: frameW, h: frameH };
        grids.push(buildGrid(img, rect, width, height, ctx, fontFamily, fit, anchorX, anchorY, keySky, minRows, revealSpeed, glyphPx, animated, grids[0]?.norm));
      }
      grid = grids[0];
      fluid = createFluid(Math.ceil(width / FLUID_CELL_PX), Math.ceil(height / FLUID_CELL_PX));
      swaps.clear();
      buildAtlas(grid.charW, grid.cellH, grid.fontSize);
      base = null;
      settling = null;
    };

    const neighbourGlyph = (glyph: string) => {
      const at = RAMP.indexOf(glyph);
      if (at < 1) return null;
      const next = at + (Math.random() < 0.5 ? -1 : 1);
      return RAMP[Math.min(RAMP.length - 1, Math.max(1, next))];
    };

    const snap = (v: number) => Math.round(v * pixelRatio) / pixelRatio;
    /** Returns true while something is moving fast enough to need the active frame rate. */
    /** The settled art without any animation; once the reveal is over, frames copy it instead of redrawing ~36k glyphs. */
    let base: HTMLCanvasElement | null = null;
    /**
     * Still art is built into `base` during the reveal: each glyph is drawn onto it once its fade-in ends,
     * so a frame only draws the layer plus the glyphs still fading in, not every revealed glyph again.
     */
    let settling: { layer: HTMLCanvasElement; lctx: CanvasRenderingContext2D; order: number[]; next: number } | null = null;
    const startSettling = (cells: readonly (Cell | null)[]) => {
      const layer = document.createElement("canvas");
      layer.width = canvas.width;
      layer.height = canvas.height;
      const lctx = layer.getContext("2d");
      if (!lctx) return null;
      lctx.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);
      const order: number[] = [];
      cells.forEach((cell, i) => {
        if (cell && atlasIndex.has(cell.glyph)) order.push(i);
      });
      order.sort((a, b) => (cells[a]?.revealAt ?? 0) - (cells[b]?.revealAt ?? 0));
      return { layer, lctx, order, next: 0 };
    };

    /** Brightness factor of the idle wave at a cell: 1 - A·(1 - sin θ). */
    const waveTheta = (x: number, y: number, phase: number) => x * 0.045 + y * 0.12 - phase;

    /** The idle wave as one destination-out gradient over the whole canvas. */
    const waveGradient = (phase: number, cssW: number, cssH: number, charW: number, cellH: number) => {
      const kx = 0.045 / charW;
      const ky = 0.12 / cellH;
      const k = Math.hypot(kx, ky);
      const span = (cssW * kx + cssH * ky) / k;
      const gradient = ctx.createLinearGradient(0, 0, (kx / k) * span, (ky / k) * span);
      const steps = Math.max(24, Math.ceil(((span * k) / (2 * Math.PI)) * 16));
      for (let i = 0; i <= steps; i++) {
        const theta = k * span * (i / steps) - phase;
        gradient.addColorStop(i / steps, `rgba(0,0,0,${(WAVE_AMPLITUDE * (1 - Math.sin(theta))).toFixed(3)})`);
      }
      return gradient;
    };

    /** Returns true while something is moving fast enough to need the active frame rate. */
    const draw = (now: number, dt: number) => {
      if (!grid || !atlas) return false;
      const t = reduceMotion ? Number.POSITIVE_INFINITY : now - start;
      if (animated) grid = grids[reduceMotion ? 0 : Math.floor((Math.max(0, t) * fps) / 1000) % frames];
      const { cols, rows, charW, cellH, cells } = grid;
      const sheet = atlas;
      const drawW = tileW / pixelRatio;
      const drawH = tileH / pixelRatio;
      const cssW = canvas.width / pixelRatio;
      const cssH = canvas.height / pixelRatio;
      let smoke = 0;
      let gusting = false;
      if (fluid && !reduceMotion) {
        gusting = blowBreeze(now, Math.min(dt, 100));
        smoke = maxDensity(fluid);
        if (smoke > 0) stepFluid(fluid, Math.min(dt, 100) / 1000, FLUID_OPTIONS);
      }
      const smokeAt = (x: number, y: number) =>
        smoke > 0 && fluid ? fluidDensityAt(fluid, ((x + 0.5) * charW) / FLUID_CELL_PX - 0.5, ((y + 0.5) * cellH) / FLUID_CELL_PX - 0.5) : 0;
      const smokeGlyph = (level: number) => SMOKE_CHARSET[Math.min(SMOKE_CHARSET.length - 1, Math.floor(level * SMOKE_CHARSET.length))];
      const phase = now * 0.0009;
      const waveFactor = (x: number, y: number) =>
        reduceMotion ? 1 : 1 - WAVE_AMPLITUDE * (1 - Math.sin(waveTheta(x, y, phase)));

      ctx.globalCompositeOperation = "source-over";
      ctx.globalAlpha = 1;
      ctx.clearRect(0, 0, cssW, cssH);

      if (animated) {
        let revealing = false;
        for (let y = 0; y < rows; y++) {
          for (let x = 0; x < cols; x++) {
            const cell = cells[y * cols + x];
            if (!cell) continue;
            if (t < cell.revealAt + REVEAL_FADE_MS) revealing = true;
            if (t < cell.revealAt) continue;
            let glyph = cell.glyph;
            let weight = cell.weight * waveFactor(x, y);
            const k = smokeAt(x, y);
            if (k > SMOKE_THRESHOLD) {
              glyph = smokeGlyph(Math.min(1, 0.6 * cell.tone + 0.5 * k));
              weight += (1 - weight) * Math.min(0.5, k);
            }
            const tile = atlasIndex.get(glyph);
            if (tile === undefined) continue;
            ctx.globalAlpha = Math.min(1, weight) * Math.min(1, (t - cell.revealAt) / REVEAL_FADE_MS);
            ctx.drawImage(sheet, tile * tileW, 0, tileW, tileH, snap(x * charW), y * cellH, drawW, drawH);
          }
        }
        ctx.globalAlpha = 1;
        return revealing || gusting || smoke > 0;
      }

      if (!base) {
        settling ??= startSettling(cells);
        if (!settling) return false;
        const { layer, lctx, order } = settling;
        const cellAt = (n: number) => {
          const i = order[n];
          const x = i % cols;
          return { cell: cells[i], x, y: (i - x) / cols };
        };
        for (; settling.next < order.length; settling.next++) {
          const { cell, x, y } = cellAt(settling.next);
          const tile = cell ? atlasIndex.get(cell.glyph) : undefined;
          if (!cell || tile === undefined || t < cell.revealAt + REVEAL_FADE_MS) break;
          lctx.globalAlpha = Math.min(1, cell.weight);
          lctx.drawImage(sheet, tile * tileW, 0, tileW, tileH, snap(x * charW), y * cellH, drawW, drawH);
        }
        ctx.drawImage(layer, 0, 0, cssW, cssH);
        if (!reduceMotion) {
          ctx.globalCompositeOperation = "destination-out";
          ctx.fillStyle = waveGradient(phase, cssW, cssH, charW, cellH);
          ctx.fillRect(0, 0, cssW, cssH);
          ctx.globalCompositeOperation = "source-over";
        }
        for (let n = settling.next; n < order.length; n++) {
          const { cell, x, y } = cellAt(n);
          const tile = cell ? atlasIndex.get(cell.glyph) : undefined;
          if (!cell || tile === undefined || t < cell.revealAt) break;
          ctx.globalAlpha = Math.min(1, cell.weight * waveFactor(x, y)) * Math.min(1, (t - cell.revealAt) / REVEAL_FADE_MS);
          ctx.drawImage(sheet, tile * tileW, 0, tileW, tileH, snap(x * charW), y * cellH, drawW, drawH);
        }
        ctx.globalAlpha = 1;
        if (settling.next === order.length) {
          base = layer;
          settling = null;
        }
        return true;
      }

      ctx.drawImage(base, 0, 0, cssW, cssH);
      if (!reduceMotion) {
        ctx.globalCompositeOperation = "destination-out";
        ctx.fillStyle = waveGradient(phase, cssW, cssH, charW, cellH);
        ctx.fillRect(0, 0, cssW, cssH);
      }

      const redraw = (i: number, glyph: string, weight: number) => {
        const tile = atlasIndex.get(glyph);
        if (tile === undefined) return;
        const x = i % cols;
        const y = (i - x) / cols;
        const px = snap(x * charW);
        const py = y * cellH;
        ctx.globalCompositeOperation = "destination-out";
        ctx.globalAlpha = 1;
        ctx.fillRect(px, py, charW, cellH);
        ctx.globalCompositeOperation = "source-over";
        ctx.globalAlpha = Math.min(1, weight);
        ctx.drawImage(sheet, tile * tileW, 0, tileW, tileH, px, py, drawW, drawH);
      };

      if (!reduceMotion) {
        const swapCount = Math.round(cells.length * IDLE_SWAPS_PER_FRAME);
        for (let n = 0; n < swapCount; n++) {
          const i = Math.floor(Math.random() * cells.length);
          const glyph = cells[i] && neighbourGlyph(cells[i].glyph);
          if (glyph) swaps.set(i, { glyph, until: now + SWAP_MS * (0.5 + Math.random()) });
        }
        for (const [i, swap] of swaps) {
          const cell = cells[i];
          if (swap.until <= now || !cell) {
            swaps.delete(i);
            continue;
          }
          const x = i % cols;
          redraw(i, swap.glyph, cell.weight * waveFactor(x, (i - x) / cols));
        }
      }

      if (smoke > 0) {
        for (let y = 0; y < rows; y++) {
          for (let x = 0; x < cols; x++) {
            const i = y * cols + x;
            const cell = cells[i];
            if (!cell) continue;
            const k = smokeAt(x, y);
            if (k <= SMOKE_THRESHOLD) continue;
            const w = cell.weight * waveFactor(x, y);
            redraw(i, smokeGlyph(Math.min(1, 0.6 * cell.tone + 0.5 * k)), w + (1 - w) * Math.min(0.5, k));
          }
        }
      }

      ctx.globalCompositeOperation = "source-over";
      ctx.globalAlpha = 1;
      return gusting || smoke > 0;
    };

    let active = true;
    const loop = (now: number) => {
      frame = 0;
      if (disposed || !visible) return;
      const dt = Math.min(100, now - lastDraw);
      if (dt >= 1000 / (active ? ACTIVE_FPS : IDLE_FPS)) {
        lastDraw = now;
        active = draw(now, dt);
      }
      if (!reduceMotion) frame = requestAnimationFrame(loop);
    };
    const kick = () => {
      if (reduceMotion) {
        draw(performance.now(), 0);
        return;
      }
      active = true;
      if (!frame) frame = requestAnimationFrame(loop);
    };

    const onLoad = async () => {
      await document.fonts.ready;
      if (disposed) return;
      layout();
      start = performance.now();
      kick();
    };
    /** Art further down the page is fetched and converted only once it comes near the viewport, keeping first load light. */
    const nearby = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        nearby.disconnect();
        img.addEventListener("load", onLoad, { once: true });
        img.src = src;
      },
      { rootMargin: "300px 0px" },
    );
    nearby.observe(wrap);

    const resizeObserver = new ResizeObserver(() => {
      layout();
      kick();
    });
    resizeObserver.observe(wrap);
    const intersection = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      if (visible) kick();
    });
    intersection.observe(wrap);
    const onPointer = (e: PointerEvent) => {
      if (!grid || !fluid || reduceMotion) return;
      const rect = canvas.getBoundingClientRect();
      const x = e.clientX - rect.left;
      const y = e.clientY - rect.top;
      const inside = x >= 0 && y >= 0 && x <= rect.width && y <= rect.height;
      const now = e.timeStamp;
      if (inside && pointer.inside) {
        const dt = Math.max(8, now - pointer.time) / 1000;
        const vx = (x - pointer.x) / dt;
        const vy = (y - pointer.y) / dt;
        const speed = Math.hypot(vx, vy);
        const radius = Math.min(SPLAT_RADIUS_MAX_PX, SPLAT_RADIUS_PX + speed * 0.02) / FLUID_CELL_PX;
        const amount = SPLAT_AMOUNT * Math.min(1, 0.25 + speed / 1500);
        splatFluid(fluid, x / FLUID_CELL_PX, y / FLUID_CELL_PX, (vx / FLUID_CELL_PX) * SPLAT_FORCE, (vy / FLUID_CELL_PX) * SPLAT_FORCE, radius, amount);
        kick();
      }
      pointer.x = x;
      pointer.y = y;
      pointer.time = now;
      pointer.inside = inside;
    };
    const onLeave = () => {
      pointer.inside = false;
    };
    window.addEventListener("pointermove", onPointer, { passive: true });
    document.documentElement.addEventListener("pointerleave", onLeave);

    return () => {
      disposed = true;
      cancelAnimationFrame(frame);
      nearby.disconnect();
      resizeObserver.disconnect();
      intersection.disconnect();
      window.removeEventListener("pointermove", onPointer);
      document.documentElement.removeEventListener("pointerleave", onLeave);
    };
  }, [src, color, fit, anchorX, anchorY, keySky, minRows, revealSpeed, glyphPx, frames, fps]);

  return (
    <div
      ref={wrapRef}
      role="img"
      aria-label={label}
      className={cn(aspectRatio ? "relative w-full" : "absolute inset-0", className)}
      style={aspectRatio ? { aspectRatio } : undefined}
    >
      <canvas ref={canvasRef} aria-hidden="true" className="absolute bottom-0 left-0 font-mono" />
    </div>
  );
}
