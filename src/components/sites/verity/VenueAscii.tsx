"use client";

import { useEffect, useRef } from "react";
import { cn } from "@/lib/utils";
import { createFluid, type Fluid, fluidDensityAt, maxDensity, splatFluid, stepFluid } from "./asciiFluid";

const RAMP = " .:-=+*#%@";
const ACTIVE_FPS = 30;
const IDLE_FPS = 12;
const REVEAL_FADE_MS = 300;
/** Idle: a slow brightness wave plus a few glyphs briefly swapping to a neighbouring density. */
const WAVE_AMPLITUDE = 0.14;
const IDLE_SWAPS_PER_FRAME = 0.002;
const SWAP_MS = 700;
/**
 * Hover: the pointer stirs a coarse smoke simulation; wherever there is smoke the art switches to the
 * smoke charset (by brightness) and the empty sky shows the smoke itself.
 */
const SMOKE_CHARSET = ["_", ">", "○"] as const;
const FLUID_CELL_PX = 8;
const SPLAT_RADIUS_PX = 30;
const SPLAT_RADIUS_MAX_PX = 80;
const SPLAT_AMOUNT = 0.4;
const SPLAT_FORCE = 0.6;
const SMOKE_THRESHOLD = 0.04;
/** In empty sky the smoke is drawn on every other column and row, so it reads as dotted dashes, not a fill. */
const SKY_SMOKE_THRESHOLD = 0.1;
const FLUID_OPTIONS = {
  diffusion: 1.5,
  diffusionIterations: 4,
  projectIterations: 10,
  velocityDissipation: 0.9,
  densityDissipation: 1.1,
} as const;
/** Light glyphs on a dark page: bright surfaces become dense ink, dark glass stays empty and reads as bands. */
const MIN_TONE = 0.12;
/** Dark surfaces (black cladding, glass) get a faint fill so solid volumes keep their silhouette. */
const DARK_FILL = ".";
const DARK_FILL_WEIGHT = 0.28;

interface Cell {
  glyph: string;
  /** 0–1 ink weight, drives opacity. */
  weight: number;
  /** 0–1 brightness of the source pixel. */
  tone: number;
  revealAt: number;
}

type Fit = "cover" | "contain";

interface Grid {
  cols: number;
  rows: number;
  charW: number;
  cellH: number;
  fontSize: number;
  cells: (Cell | null)[];
}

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
  width: number,
  height: number,
  ctx: CanvasRenderingContext2D,
  fontFamily: string,
  fit: Fit,
  anchorX: number,
  anchorY: number,
): Grid {
  /** Smallest sizes that still render distinct glyph shapes on retina screens. */
  const fontSize = width >= 810 ? 6 : 5;
  ctx.font = `${fontSize}px ${fontFamily}`;
  const charW = ctx.measureText("M").width;
  const cellH = Math.round(fontSize * 1.25);
  const cols = Math.floor(width / charW);
  const rows = Math.floor(height / cellH);

  const sample = document.createElement("canvas");
  sample.width = cols;
  sample.height = rows;
  const sctx = sample.getContext("2d", { willReadFrequently: true });
  if (!sctx) return { cols, rows, charW, cellH, fontSize, cells: [] };
  sctx.imageSmoothingQuality = "high";
  const targetAspect = (cols * charW) / (rows * cellH);
  const imgAspect = img.naturalWidth / img.naturalHeight;
  let imgTop = 0;
  let imgRows = rows;
  if (fit === "cover") {
    const sw = imgAspect > targetAspect ? img.naturalHeight * targetAspect : img.naturalWidth;
    const sh = imgAspect > targetAspect ? img.naturalHeight : img.naturalWidth / targetAspect;
    sctx.drawImage(img, (img.naturalWidth - sw) * anchorX, (img.naturalHeight - sh) * anchorY, sw, sh, 0, 0, cols, rows);
  } else {
    const dw = imgAspect > targetAspect ? cols : (rows * cellH * imgAspect) / charW;
    imgRows = imgAspect > targetAspect ? (cols * charW) / imgAspect / cellH : rows;
    imgTop = rows - imgRows;
    sctx.drawImage(img, (cols - dw) / 2, imgTop, dw, imgRows);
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
    const sky = outside || (b - r > 22 && b > 110) || (l > 215 && y < 0.5 && Math.abs(r - b) < 35);
    lum[i] = l;
    ground[i] = sky ? 0 : 1;
  }

  const solid = [...lum].filter((_, i) => ground[i]);
  const lo = percentile(solid, 3);
  const hi = percentile(solid, 97);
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
  const edgeThreshold = percentile(grads, 90);

  const cells: (Cell | null)[] = new Array(cols * rows).fill(null);
  for (let y = 0; y < rows; y++) {
    for (let x = 0; x < cols; x++) {
      const i = y * cols + x;
      if (!ground[i]) continue;
      const tone = Math.min(1, Math.max(0, (lum[i] - lo) / Math.max(1, hi - lo))) ** 1.3;
      const isEdge = Math.hypot(gxs[i], gys[i]) > edgeThreshold;
      const dark = !isEdge && tone < MIN_TONE;
      const glyph = isEdge ? edgeGlyph(gxs[i], gys[i]) : dark ? DARK_FILL : RAMP[Math.max(1, Math.round(tone * (RAMP.length - 1)))];
      const revealAt = 150 + (x / cols) * 1100 + (y / rows) * 250 + Math.random() * 450;
      cells[i] = { glyph, weight: isEdge ? 0.95 : dark ? DARK_FILL_WEIGHT : 0.35 + tone * 0.65, tone, revealAt };
    }
  }
  return { cols, rows, charW, cellH, fontSize, cells };
}

export interface VenueAsciiProps {
  src: string;
  label: string;
  /** Glyph colour; ink weight is applied as opacity. */
  color: string;
  /** Without it the component fills its positioned parent and crops the photo to cover. */
  aspectRatio?: number;
  /** `cover` crops the photo to fill the box; `contain` shows all of it, bottom-centred. */
  fit?: Fit;
  /** For `cover`: which part of the photo stays visible, 0 = left/top, 1 = right/bottom. */
  anchorX?: number;
  anchorY?: number;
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
    img.src = src;

    let grid: Grid | null = null;
    let fluid: Fluid | null = null;
    let pixelRatio = 1;
    let start = performance.now();
    let frame = 0;
    let lastDraw = 0;
    let visible = true;
    let disposed = false;
    const pointer = { x: 0, y: 0, time: 0, inside: false };
    const swaps = new Map<number, { glyph: string; until: number }>();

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
      grid = buildGrid(img, width, height, ctx, getComputedStyle(canvas).fontFamily, fit, anchorX, anchorY);
      fluid = createFluid(Math.ceil(width / FLUID_CELL_PX), Math.ceil(height / FLUID_CELL_PX));
      swaps.clear();
    };

    const neighbourGlyph = (glyph: string) => {
      const at = RAMP.indexOf(glyph);
      if (at < 1) return null;
      const next = at + (Math.random() < 0.5 ? -1 : 1);
      return RAMP[Math.min(RAMP.length - 1, Math.max(1, next))];
    };

    const snap = (v: number) => Math.round(v * pixelRatio) / pixelRatio;
    /** Returns true while something is moving fast enough to need the active frame rate. */
    const draw = (now: number, dt: number) => {
      if (!grid) return false;
      const t = reduceMotion ? Number.POSITIVE_INFINITY : now - start;
      const { cols, rows, charW, cellH, fontSize, cells } = grid;
      let smoke = 0;
      if (fluid && !reduceMotion) {
        smoke = maxDensity(fluid);
        if (smoke > 0) stepFluid(fluid, Math.min(dt, 100) / 1000, FLUID_OPTIONS);
      }
      const smokeAt = (x: number, y: number) =>
        smoke > 0 && fluid ? fluidDensityAt(fluid, ((x + 0.5) * charW) / FLUID_CELL_PX - 0.5, ((y + 0.5) * cellH) / FLUID_CELL_PX - 0.5) : 0;
      const smokeGlyph = (level: number) => SMOKE_CHARSET[Math.min(SMOKE_CHARSET.length - 1, Math.floor(level * SMOKE_CHARSET.length))];

      if (!reduceMotion) {
        const swapCount = Math.round(cells.length * IDLE_SWAPS_PER_FRAME);
        for (let n = 0; n < swapCount; n++) {
          const i = Math.floor(Math.random() * cells.length);
          const glyph = cells[i] && neighbourGlyph(cells[i].glyph);
          if (glyph) swaps.set(i, { glyph, until: now + SWAP_MS * (0.5 + Math.random()) });
        }
      }

      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.font = `${fontSize}px ${getComputedStyle(canvas).fontFamily}`;
      ctx.textBaseline = "top";
      ctx.fillStyle = color;
      const wavePhase = now * 0.0009;
      let revealing = false;
      for (let y = 0; y < rows; y++) {
        for (let x = 0; x < cols; x++) {
          const i = y * cols + x;
          const cell = cells[i];
          const k = smokeAt(x, y);
          const px = snap(x * charW);
          const py = y * cellH;
          if (!cell) {
            if (k > SKY_SMOKE_THRESHOLD && x % 2 === 0 && y % 2 === 0) {
              ctx.globalAlpha = Math.min(0.6, k * 0.9);
              ctx.fillText(smokeGlyph(Math.min(1, k * 1.2)), px, py);
            }
            continue;
          }
          if (t < cell.revealAt + REVEAL_FADE_MS) revealing = true;
          if (t < cell.revealAt) continue;
          let glyph = cell.glyph;
          let weight = cell.weight;
          if (!reduceMotion) weight *= 1 - WAVE_AMPLITUDE + WAVE_AMPLITUDE * Math.sin(x * 0.045 + y * 0.12 - wavePhase);
          const swap = swaps.get(i);
          if (swap) {
            if (swap.until > now) glyph = swap.glyph;
            else swaps.delete(i);
          }
          if (k > SMOKE_THRESHOLD) {
            glyph = smokeGlyph(Math.min(1, 0.55 * cell.tone + 0.6 * k));
            weight += (1 - weight) * Math.min(1, k * 1.5);
          }
          ctx.globalAlpha = Math.min(1, weight) * Math.min(1, (t - cell.revealAt) / REVEAL_FADE_MS);
          ctx.fillText(glyph, px, py);
        }
      }
      ctx.globalAlpha = 1;
      return revealing || smoke > 0;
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
    if (img.complete) void onLoad();
    else img.addEventListener("load", onLoad, { once: true });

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
      resizeObserver.disconnect();
      intersection.disconnect();
      window.removeEventListener("pointermove", onPointer);
      document.documentElement.removeEventListener("pointerleave", onLeave);
    };
  }, [src, color, fit, anchorX, anchorY]);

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
