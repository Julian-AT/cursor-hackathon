"use client";

import { useEffect, useRef } from "react";
import { cn } from "@/lib/utils";

const FPS = 30;
const REVEAL_FADE_MS = 300;
const POINTER_RADIUS = 12;
/** Four flat tone bands, darkest first; each band is one glyph so surfaces read as solid planes. */
const BAND_GLYPHS = [".", ":", "=", "#"] as const;
const BAND_WEIGHTS = [0.3, 0.45, 0.7, 0.95] as const;
const BAND_QUANTILES = [25, 50, 75] as const;
const EDGE_WEIGHT = 0.95;
/** Minimum change in the smoothed band field (in bands per cell) for a boundary to get a line glyph. */
const EDGE_MIN_SLOPE = 0.25;

interface Cell {
  glyph: string;
  /** 0–1 ink weight, drives opacity. */
  weight: number;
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

function boxBlur(src: Float32Array, cols: number, rows: number): Float32Array {
  const out = new Float32Array(src.length);
  for (let y = 0; y < rows; y++) {
    for (let x = 0; x < cols; x++) {
      let sum = 0;
      let n = 0;
      for (let dy = -1; dy <= 1; dy++) {
        for (let dx = -1; dx <= 1; dx++) {
          const yy = y + dy;
          const xx = x + dx;
          if (yy < 0 || yy >= rows || xx < 0 || xx >= cols) continue;
          sum += src[yy * cols + xx];
          n++;
        }
      }
      out[y * cols + x] = sum / n;
    }
  }
  return out;
}

/**
 * Converts the photo (sky already transparent, pre-smoothed with a median filter) into a character grid:
 * brightness is quantised into four flat bands with one glyph each, and only the cells on the bright side of
 * a band boundary get a directional line glyph (- / | \\), so outlines stay single and straight.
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
  const fontSize = width >= 1200 ? 10 : width >= 810 ? 9 : 8;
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
  if (fit === "cover") {
    const sw = imgAspect > targetAspect ? img.naturalHeight * targetAspect : img.naturalWidth;
    const sh = imgAspect > targetAspect ? img.naturalHeight : img.naturalWidth / targetAspect;
    sctx.drawImage(img, (img.naturalWidth - sw) * anchorX, (img.naturalHeight - sh) * anchorY, sw, sh, 0, 0, cols, rows);
  } else {
    const dw = imgAspect > targetAspect ? cols : (rows * cellH * imgAspect) / charW;
    const dh = imgAspect > targetAspect ? (cols * charW) / imgAspect / cellH : rows;
    sctx.drawImage(img, (cols - dw) / 2, rows - dh, dw, dh);
  }
  const { data } = sctx.getImageData(0, 0, cols, rows);

  const size = cols * rows;
  const lum = new Float32Array(size);
  const solid: number[] = [];
  for (let i = 0; i < size; i++) {
    lum[i] = (0.2126 * data[i * 4] + 0.7152 * data[i * 4 + 1] + 0.0722 * data[i * 4 + 2]) / 255;
    if (data[i * 4 + 3] >= 128) solid.push(lum[i]);
  }
  const cuts = BAND_QUANTILES.map((q) => percentile(solid, q));

  const raw = new Int8Array(size);
  for (let i = 0; i < size; i++) {
    raw[i] = data[i * 4 + 3] < 128 ? -1 : cuts.filter((c) => lum[i] >= c).length;
  }
  const band = Int8Array.from(raw);
  for (let y = 0; y < rows; y++) {
    for (let x = 1; x < cols - 1; x++) {
      const i = y * cols + x;
      const trio = [raw[i - 1], raw[i], raw[i + 1]];
      if (trio.some((v) => v < 0)) continue;
      band[i] = trio.sort((p, q) => p - q)[1];
    }
  }

  const field = boxBlur(boxBlur(Float32Array.from(band, (v) => (v < 0 ? -1.5 : v)), cols, rows), cols, rows);
  const at = (x: number, y: number) => field[Math.min(rows - 1, Math.max(0, y)) * cols + Math.min(cols - 1, Math.max(0, x))];

  const cells: (Cell | null)[] = new Array(size).fill(null);
  for (let y = 0; y < rows; y++) {
    for (let x = 0; x < cols; x++) {
      const i = y * cols + x;
      const v = band[i];
      if (v < 0) continue;
      const lowerNeighbour =
        (y > 0 && band[i - cols] < v) ||
        (y < rows - 1 && band[i + cols] < v) ||
        (x > 0 && band[i - 1] < v) ||
        (x < cols - 1 && band[i + 1] < v);
      const gx = (at(x + 1, y) - at(x - 1, y)) / 2;
      const gy = (at(x, y + 1) - at(x, y - 1)) / 2;
      const isEdge = lowerNeighbour && Math.hypot(gx, gy) > EDGE_MIN_SLOPE;
      const revealAt = 150 + (x / cols) * 1100 + (y / rows) * 250 + Math.random() * 450;
      cells[i] = isEdge
        ? { glyph: edgeGlyph(gx, gy), weight: EDGE_WEIGHT, revealAt }
        : { glyph: BAND_GLYPHS[v], weight: BAND_WEIGHTS[v], revealAt };
    }
  }
  return { cols, rows, charW, cellH, fontSize, cells };
}

export interface VenueAsciiProps {
  src: string;
  label: string;
  /** Glyph colour; ink weight is applied as opacity. */
  color: string;
  /** Colour for the reveal, scan line, flicker and pointer highlight. */
  accent: string;
  /** Without it the component fills its positioned parent and crops the photo to cover. */
  aspectRatio?: number;
  /** `cover` crops the photo to fill the box; `contain` shows all of it, bottom-centred. */
  fit?: Fit;
  /** For `cover`: which part of the photo stays visible, 0 = left/top, 1 = right/bottom. */
  anchorX?: number;
  anchorY?: number;
  className?: string;
}

/** Animated ASCII rendering of a photo (cover-fit, anchored to the bottom edge). */
export function VenueAscii({
  src,
  label,
  color,
  accent,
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
    let pixelRatio = 1;
    let start = performance.now();
    let frame = 0;
    let lastDraw = 0;
    let visible = true;
    let disposed = false;
    const pointer = { x: -1e3, y: -1e3 };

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
    };

    const snap = (v: number) => Math.round(v * pixelRatio) / pixelRatio;
    const draw = (now: number) => {
      if (!grid) return false;
      const t = reduceMotion ? Number.POSITIVE_INFINITY : now - start;
      const { cols, rows, charW, cellH, fontSize, cells } = grid;
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.font = `${fontSize}px ${getComputedStyle(canvas).fontFamily}`;
      ctx.textBaseline = "top";

      let revealing = false;
      const highlighted: [string, number, number, number][] = [];
      ctx.fillStyle = color;
      for (let y = 0; y < rows; y++) {
        for (let x = 0; x < cols; x++) {
          const cell = cells[y * cols + x];
          if (!cell) continue;
          if (t < cell.revealAt + REVEAL_FADE_MS) revealing = true;
          if (t < cell.revealAt) continue;
          const px = snap(x * charW);
          const py = y * cellH;
          const pd = Math.hypot((x - pointer.x) * 0.55, y - pointer.y);
          if (pd < POINTER_RADIUS) {
            highlighted.push([cell.glyph, px, py, 0.35 + 0.65 * (1 - pd / POINTER_RADIUS)]);
            continue;
          }
          ctx.globalAlpha = cell.weight * Math.min(1, (t - cell.revealAt) / REVEAL_FADE_MS);
          ctx.fillText(cell.glyph, px, py);
        }
      }
      ctx.fillStyle = accent;
      for (const [glyph, px, py, alpha] of highlighted) {
        ctx.globalAlpha = alpha;
        ctx.fillText(glyph, px, py);
      }
      ctx.globalAlpha = 1;
      return revealing;
    };

    const loop = (now: number) => {
      frame = 0;
      if (disposed || !visible) return;
      if (now - lastDraw < 1000 / FPS) {
        frame = requestAnimationFrame(loop);
        return;
      }
      lastDraw = now;
      if (draw(now)) frame = requestAnimationFrame(loop);
    };
    const kick = () => {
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
      if (!grid) return;
      const rect = canvas.getBoundingClientRect();
      pointer.x = (e.clientX - rect.left) / grid.charW;
      pointer.y = (e.clientY - rect.top) / grid.cellH;
      kick();
    };
    const onLeave = () => {
      pointer.x = -1e3;
      pointer.y = -1e3;
      kick();
    };
    wrap.addEventListener("pointermove", onPointer);
    wrap.addEventListener("pointerleave", onLeave);

    return () => {
      disposed = true;
      cancelAnimationFrame(frame);
      resizeObserver.disconnect();
      intersection.disconnect();
      wrap.removeEventListener("pointermove", onPointer);
      wrap.removeEventListener("pointerleave", onLeave);
    };
  }, [src, color, accent, fit, anchorX, anchorY]);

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
