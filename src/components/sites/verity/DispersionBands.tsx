"use client";

import { useEffect, useRef } from "react";
import { FRAGMENT_SHADER, VERTEX_SHADER } from "./dispersionShaders";

export interface DispersionBandsProps {
  /** Up to 8 hex colors (`#rrggbb`) sampled as a palette across the bands. */
  colors: readonly string[];
  seed: number;
  speed: number;
  lensScale: number;
  lensSpacingX?: number;
  lensSpacingY?: number;
  lensRadius?: number;
  edgeDisp?: number;
  ephemeralAmp?: number;
  dispersionStrength?: number;
  className?: string;
}

const MAX_COLORS = 8;
const MAX_PIXEL_RATIO = 1.5;

function hexToRgba(hex: string): [number, number, number, number] {
  const n = Number.parseInt(hex.replace("#", ""), 16);
  return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255, 1];
}

function compile(gl: WebGL2RenderingContext, type: number, source: string): WebGLShader {
  const shader = gl.createShader(type);
  if (!shader) throw new Error("Unable to create shader");
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
    throw new Error(gl.getShaderInfoLog(shader) ?? "Shader compile failed");
  }
  return shader;
}

/**
 * Animated WebGL2 band/lens gradient used for the cyan "light bar" visuals.
 * Renders only while on screen and draws a single still frame for reduced motion.
 */
export function DispersionBands({
  colors,
  seed,
  speed,
  lensScale,
  lensSpacingX = 0.4,
  lensSpacingY = 0.01,
  lensRadius = 0.1,
  edgeDisp = 5,
  ephemeralAmp = 0,
  dispersionStrength = 0,
  className,
}: DispersionBandsProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const colorKey = colors.join(",");

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const gl = canvas.getContext("webgl2", { antialias: false, premultipliedAlpha: false });
    if (!gl) return;

    const program = gl.createProgram();
    gl.attachShader(program, compile(gl, gl.VERTEX_SHADER, VERTEX_SHADER));
    gl.attachShader(program, compile(gl, gl.FRAGMENT_SHADER, FRAGMENT_SHADER));
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
      throw new Error(gl.getProgramInfoLog(program) ?? "Program link failed");
    }
    gl.useProgram(program);

    const quad = new Float32Array([-1, -1, 0, 0, 1, -1, 1, 0, -1, 1, 0, 1, 1, 1, 1, 1]);
    const buffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.bufferData(gl.ARRAY_BUFFER, quad, gl.STATIC_DRAW);
    const aPosition = gl.getAttribLocation(program, "a_position");
    const aTexCoord = gl.getAttribLocation(program, "a_texCoord");
    gl.enableVertexAttribArray(aPosition);
    gl.vertexAttribPointer(aPosition, 2, gl.FLOAT, false, 16, 0);
    gl.enableVertexAttribArray(aTexCoord);
    gl.vertexAttribPointer(aTexCoord, 2, gl.FLOAT, false, 16, 8);

    const u = (name: string) => gl.getUniformLocation(program, name);
    const palette = new Float32Array(MAX_COLORS * 4);
    colorKey
      .split(",")
      .slice(0, MAX_COLORS)
      .forEach((c, i) => palette.set(hexToRgba(c), i * 4));
    gl.uniform4fv(u("u_colors"), palette);
    gl.uniform1i(u("u_colors_length"), Math.min(colors.length, MAX_COLORS));
    gl.uniform1f(u("u_seed"), seed);
    gl.uniform1f(u("u_speed"), speed);
    gl.uniform1f(u("u_ephemeralAmp"), ephemeralAmp);
    gl.uniform1f(u("u_lensScale"), lensScale);
    gl.uniform1f(u("u_lensSpacingX"), lensSpacingX);
    gl.uniform1f(u("u_lensSpacingY"), lensSpacingY);
    gl.uniform1f(u("u_lensRadius"), lensRadius);
    gl.uniform1f(u("u_dispersionStrength"), dispersionStrength);
    gl.uniform1f(u("u_edgeDisp"), edgeDisp);
    const uTime = u("u_time");
    const uResolution = u("u_resolution");

    const resize = () => {
      const ratio = Math.min(window.devicePixelRatio || 1, MAX_PIXEL_RATIO);
      const w = Math.max(1, Math.round(canvas.clientWidth * ratio));
      const h = Math.max(1, Math.round(canvas.clientHeight * ratio));
      if (canvas.width === w && canvas.height === h) return;
      canvas.width = w;
      canvas.height = h;
      gl.viewport(0, 0, w, h);
      gl.uniform2f(uResolution, w, h);
    };

    const start = performance.now();
    const draw = (now: number) => {
      resize();
      gl.uniform1f(uTime, (now - start) / 1000);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    };

    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let frame = 0;
    let visible = false;
    const loop = (now: number) => {
      draw(now);
      frame = visible && !reduceMotion ? requestAnimationFrame(loop) : 0;
    };
    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      if (visible && !frame) frame = requestAnimationFrame(loop);
    });
    observer.observe(canvas);
    const resizeObserver = new ResizeObserver(() => {
      if (!frame) draw(performance.now());
    });
    resizeObserver.observe(canvas);

    return () => {
      observer.disconnect();
      resizeObserver.disconnect();
      cancelAnimationFrame(frame);
      gl.deleteBuffer(buffer);
      gl.deleteProgram(program);
    };
  }, [
    colorKey,
    colors.length,
    seed,
    speed,
    lensScale,
    lensSpacingX,
    lensSpacingY,
    lensRadius,
    edgeDisp,
    ephemeralAmp,
    dispersionStrength,
  ]);

  return <canvas ref={canvasRef} aria-hidden="true" className={className ?? "block h-full w-full"} />;
}
