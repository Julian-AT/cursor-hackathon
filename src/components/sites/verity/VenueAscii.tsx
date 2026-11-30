"use client";

import { useEffect, useRef } from "react";
import { cn } from "@/lib/utils";

const RAMP = " .:-=+*#%@";
const SCRAMBLE = "!<>-_\\/[]{}=+*^?#%@";
const FPS = 30;
const SCAN_PERIOD_MS = 7000;
const POINTER_RADIUS = 12;
/** Lighter cells stay empty so the white facade reads as bands, not texture. */
const MIN_TONE = 0.12;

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
): Grid {
  const targetCols = Math.max(80, Math.min(420, Math.round(width / 4.4)));
  const probeSize = 100;
  ctx.font = `${probeSize}px ${fontFamily}`;
  const charRatio = ctx.measureText("M").width / probeSize;
  const fontSize = width / (targetCols * charRatio);
  const charW = fontSize * charRatio;
  const cellH = fontSize * 1.18;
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
    sctx.drawImage(img, (img.naturalWidth - sw) / 2, img.naturalHeight - sh, sw, sh, 0, 0, cols, rows);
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
  const edgeThreshold = percentile(grads, 88);

  const cells: (Cell | null)[] = new Array(cols * rows).fill(null);
  for (let y = 0; y < rows; y++) {
    for (let x = 0; x < cols; x++) {
      const i = y * cols + x;
      if (!ground[i]) continue;
      const tone = (1 - Math.min(1, Math.max(0, (lum[i] - lo) / Math.max(1, hi - lo)))) ** 1.6;
      const isEdge = Math.hypot(gxs[i], gys[i]) > edgeThreshold;
      if (!isEdge && tone < MIN_TONE) continue;
      const glyph = isEdge ? edgeGlyph(gxs[i], gys[i]) : RAMP[Math.max(1, Math.round(tone * (RAMP.length - 1)))];
      const revealAt = 150 + (x / cols) * 1100 + (y / rows) * 250 + Math.random() * 450;
      cells[i] = { glyph, weight: isEdge ? 0.9 : 0.3 + tone * 0.65, revealAt };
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
  /** `cover` crops the photo to fill the box (bottom-anchored); `contain` shows all of it, bottom-centred. */
  fit?: Fit;
  className?: string;
}

/** Animated ASCII rendering of a photo (cover-fit, anchored to the bottom edge). */
export function VenueAscii({ src, label, color, accent, aspectRatio, fit = "cover", className }: VenueAsciiProps) {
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
    let start = performance.now();
    let frame = 0;
    let lastDraw = 0;
    let visible = true;
    let disposed = false;
    const pointer = { x: -1e3, y: -1e3 };
    const flickers = new Map<number, { glyph: string; until: number }>();

    const layout = () => {
      if (!img.complete || !img.naturalWidth) return;
      const width = wrap.clientWidth;
      const height = wrap.clientHeight;
      const ratio = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(width * ratio);
      canvas.height = Math.round(height * ratio);
      ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
      grid = buildGrid(img, width, height, ctx, getComputedStyle(canvas).fontFamily, fit);
    };

    const draw = (now: number) => {
      if (!grid) return;
      const t = reduceMotion ? Number.POSITIVE_INFINITY : now - start;
      const { cols, rows, charW, cellH, fontSize, cells } = grid;
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.font = `${fontSize}px ${getComputedStyle(canvas).fontFamily}`;
      ctx.textBaseline = "top";

      const scan = reduceMotion ? -1e3 : ((now % SCAN_PERIOD_MS) / SCAN_PERIOD_MS) * (cols + rows) * 1.3 - rows * 0.3;
      if (!reduceMotion && Math.random() < 0.35) {
        const idx = Math.floor(Math.random() * cells.length);
        if (cells[idx]) flickers.set(idx, { glyph: SCRAMBLE[Math.floor(Math.random() * SCRAMBLE.length)], until: now + 180 });
      }

      const accentCells: [string, number, number, number][] = [];
      ctx.fillStyle = color;
      for (let y = 0; y < rows; y++) {
        for (let x = 0; x < cols; x++) {
          const i = y * cols + x;
          const cell = cells[i];
          if (!cell || t < cell.revealAt) continue;
          const px = x * charW;
          const py = y * cellH;
          if (t < cell.revealAt + 260) {
            accentCells.push([SCRAMBLE[(x * 7 + y * 13 + Math.floor(t / 60)) % SCRAMBLE.length], px, py, 0.9]);
            continue;
          }
          const flicker = flickers.get(i);
          if (flicker && flicker.until > now) {
            accentCells.push([flicker.glyph, px, py, 0.85]);
            continue;
          }
          const scanDist = Math.abs(x * 0.55 + y - scan);
          const pd = Math.hypot((x - pointer.x) * 0.55, y - pointer.y);
          if (scanDist < 1.6 || pd < POINTER_RADIUS) {
            const strength = Math.max(scanDist < 1.6 ? 1 - scanDist / 1.6 : 0, pd < POINTER_RADIUS ? 1 - pd / POINTER_RADIUS : 0);
            accentCells.push([cell.glyph, px, py, 0.35 + 0.65 * strength]);
            continue;
          }
          ctx.globalAlpha = cell.weight;
          ctx.fillText(cell.glyph, px, py);
        }
      }
      ctx.fillStyle = accent;
      for (const [glyph, px, py, alpha] of accentCells) {
        ctx.globalAlpha = alpha;
        ctx.fillText(glyph, px, py);
      }
      ctx.globalAlpha = 1;
      for (const [idx, f] of flickers) if (f.until <= now) flickers.delete(idx);
    };

    const loop = (now: number) => {
      frame = 0;
      if (disposed || !visible) return;
      if (now - lastDraw >= 1000 / FPS) {
        lastDraw = now;
        draw(now);
      }
      if (!reduceMotion) frame = requestAnimationFrame(loop);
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
      if (reduceMotion) draw(performance.now());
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
    };
    const onLeave = () => {
      pointer.x = -1e3;
      pointer.y = -1e3;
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
  }, [src, color, accent, fit]);

  return (
    <div
      ref={wrapRef}
      role="img"
      aria-label={label}
      className={cn(aspectRatio ? "relative w-full" : "absolute inset-0", className)}
      style={aspectRatio ? { aspectRatio } : undefined}
    >
      <canvas ref={canvasRef} aria-hidden="true" className="absolute inset-0 h-full w-full font-mono" />
    </div>
  );
}
