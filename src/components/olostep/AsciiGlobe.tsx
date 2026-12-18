"use client";

import { useEffect, useRef } from "react";
import { edgeGlyph, isLand, pingWeight, sampleGlobe, sweepWeight } from "./globe";

/** Same ramp, edge glyphs and ink-as-opacity treatment as the landing page's VenueAscii. */
const RAMP = " .:-=+*#%@";
const EDGES = ["-", "/", "|", "\\"] as const;
const ROWS = 62;
const LINE_HEIGHT = 1.25;
const TILT = 0.4;
const RADIANS_PER_SECOND = 0.14;
const FPS = 30;
const WAVE_AMPLITUDE = 0.12;
/** Atmosphere ring just outside the disc, as a share of the radius. */
const HALO = 0.06;
/** One full turn of the accent band; it crosses the visible face left to right, with the spin, for the first half. */
const SWEEP_SECONDS = 9;
const SWEEP_WIDTH = 0.18;
/** Share of the ink handed to the accent at the band's centre. */
const SWEEP_MIX = 0.85;
const PING_SECONDS = 1.1;
/** Chance that a land cell pings in a given slot; a few cells at a time across the globe. */
const PING_RATE = 0.004;

type Atlas = { sheet: HTMLCanvasElement; tileW: number; tileH: number; index: Map<string, number> };

function buildAtlas(color: string, font: string, charW: number, cellH: number, ratio: number): Atlas | null {
  const glyphs = [...RAMP.slice(1), ...EDGES];
  const tileW = Math.ceil(charW * ratio) + 1;
  const tileH = Math.ceil(cellH * ratio);
  const sheet = document.createElement("canvas");
  sheet.width = tileW * glyphs.length;
  sheet.height = tileH;
  const context = sheet.getContext("2d");
  if (!context) return null;
  context.font = font;
  context.textBaseline = "top";
  context.fillStyle = color;
  const index = new Map<string, number>();
  glyphs.forEach((glyph, i) => {
    index.set(glyph, i);
    context.fillText(glyph, i * tileW, 0);
  });
  return { sheet, tileW, tileH, index };
}

/** A slowly turning ASCII Earth with light, a specular glint and an atmosphere ring. Fills its parent. */
export function AsciiGlobe({
  fontFamily,
  className,
  color = "#26251E",
  accentColor = "#1369E6",
}: {
  fontFamily: string;
  className?: string;
  color?: string;
  accentColor?: string;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const context = canvas?.getContext("2d");
    if (!canvas || !context) return;

    let width = 0;
    let height = 0;
    let ratio = 1;
    let cellH = 0;
    let charW = 0;
    let cols = 0;
    let ink: Atlas | null = null;
    let accent: Atlas | null = null;

    const layout = () => {
      const rect = canvas.getBoundingClientRect();
      ratio = Math.min(window.devicePixelRatio || 1, 2);
      width = rect.width;
      height = rect.height;
      canvas.width = Math.round(width * ratio);
      canvas.height = Math.round(height * ratio);
      context.setTransform(ratio, 0, 0, ratio, 0, 0);
      cellH = height / ROWS;
      const fontSize = cellH / LINE_HEIGHT;
      const font = `500 ${fontSize * ratio}px ${fontFamily}`;
      context.font = `500 ${fontSize}px ${fontFamily}`;
      charW = context.measureText("M").width;
      cols = Math.floor(width / charW);
      ink = buildAtlas(color, font, charW, cellH, ratio);
      accent = buildAtlas(accentColor, font, charW, cellH, ratio);
    };

    const stamp = (atlas: Atlas | null, glyph: string, col: number, row: number, offsetX: number, alpha: number) => {
      const i = atlas?.index.get(glyph);
      if (!atlas || i === undefined || alpha <= 0.02) return;
      context.globalAlpha = Math.min(1, alpha);
      context.drawImage(atlas.sheet, i * atlas.tileW, 0, atlas.tileW, atlas.tileH, offsetX + col * charW, row * cellH, atlas.tileW / ratio, atlas.tileH / ratio);
    };

    /** Draws a glyph in ink, handing `mix` of it to the accent colour with a lift so faint glyphs still show blue. */
    const paint = (glyph: string, col: number, row: number, offsetX: number, alpha: number, mix: number) => {
      if (mix <= 0.01) {
        stamp(ink, glyph, col, row, offsetX, alpha);
        return;
      }
      stamp(ink, glyph, col, row, offsetX, alpha * (1 - mix));
      stamp(accent, glyph, col, row, offsetX, mix * Math.min(1, alpha * 1.2 + 0.12));
    };

    const draw = (time: number, animated: boolean) => {
      context.clearRect(0, 0, width, height);
      const offsetX = (width - cols * charW) / 2;
      const radius = (Math.min(width, height) / 2) * (1 - HALO);
      const centerX = width / 2;
      const centerY = height / 2;
      const seconds = time / 1000;
      const rotation = seconds * RADIANS_PER_SECOND;
      const sweepPhase = Math.PI / 2 - ((seconds / SWEEP_SECONDS) % 1) * 2 * Math.PI;

      const landGrid = new Int8Array(cols * ROWS).fill(-1);
      const light = new Float32Array(cols * ROWS);
      const radial = new Float32Array(cols * ROWS);
      const sweep = new Float32Array(cols * ROWS);
      for (let row = 0; row < ROWS; row++) {
        for (let col = 0; col < cols; col++) {
          const i = row * cols + col;
          const u = (offsetX + (col + 0.5) * charW - centerX) / radius;
          const v = (centerY - (row + 0.5) * cellH) / radius;
          radial[i] = Math.hypot(u, v);
          if (animated) sweep[i] = SWEEP_MIX * sweepWeight(u, v, sweepPhase, SWEEP_WIDTH);
          const sample = sampleGlobe(u, v, rotation, TILT);
          if (!sample) continue;
          landGrid[i] = isLand(sample.lon, sample.lat) ? 1 : 0;
          light[i] = sample.light + sample.glint;
        }
      }

      const at = (col: number, row: number) => (col < 0 || row < 0 || col >= cols || row >= ROWS ? 0 : Math.max(0, landGrid[row * cols + col]));

      for (let row = 0; row < ROWS; row++) {
        for (let col = 0; col < cols; col++) {
          const i = row * cols + col;
          const r = radial[i];

          if (landGrid[i] < 0) {
            if (r > 1 + HALO) continue;
            const glow = 1 - (r - 1) / HALO;
            if ((col + row) % 2 === 0) stamp(ink, glow > 0.6 ? ":" : ".", col, row, offsetX, 0.22 * glow);
            continue;
          }

          const wave = WAVE_AMPLITUDE * Math.sin(seconds * 1.3 + col * 0.09 + row * 0.05);
          const tone = Math.min(1, Math.max(0, light[i] + wave));
          const rim = r > 0.9 ? (r - 0.9) / 0.1 : 0;

          if (landGrid[i] === 1) {
            const ping = animated ? pingWeight(i, seconds, PING_SECONDS, PING_RATE) : 0;
            const mix = Math.max(sweep[i], ping);
            const gx = at(col + 1, row) - at(col - 1, row);
            const gy = at(col, row + 1) - at(col, row - 1);
            if (gx !== 0 || gy !== 0) {
              paint(edgeGlyph(gx, gy), col, row, offsetX, Math.max(0.25 + 0.75 * tone, ping), mix);
              continue;
            }
            const glyph = RAMP[Math.max(3, Math.round((0.2 + 0.8 * tone) * (RAMP.length - 1)))];
            paint(glyph, col, row, offsetX, Math.max(0.14 + 0.86 * tone, ping), mix);
            continue;
          }

          const seaTone = Math.min(1, 0.1 + 0.4 * tone + 0.4 * rim);
          if (seaTone < 0.3 && sweep[i] < 0.2 && (col + row) % 2 !== 0) continue;
          const glyph = RAMP[Math.max(1, Math.min(2, Math.round(seaTone * 4)))];
          paint(glyph, col, row, offsetX, 0.08 + 0.3 * seaTone, sweep[i]);
        }
      }
      context.globalAlpha = 1;
    };

    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const observer = new ResizeObserver(() => {
      layout();
      if (still) draw(0, false);
    });
    observer.observe(canvas);
    layout();

    const fontReady = document.fonts.load(`16px ${fontFamily}`).then(layout);
    if (still) {
      void fontReady.then(() => draw(0, false));
      return () => observer.disconnect();
    }

    let last = 0;
    let frame = requestAnimationFrame(function tick(time) {
      if (time - last >= 1000 / FPS) {
        last = time;
        draw(time, true);
      }
      frame = requestAnimationFrame(tick);
    });
    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
    };
  }, [fontFamily, color, accentColor]);

  return <canvas ref={canvasRef} aria-hidden="true" className={className} />;
}
