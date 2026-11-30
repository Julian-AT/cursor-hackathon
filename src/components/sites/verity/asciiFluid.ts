/**
 * Small "stable fluids" solver (Jos Stam, 1999) on a coarse grid, used as a smoke-like mask that the pointer
 * stirs. Coordinates are grid cells; velocities are cells per second.
 */
export interface Fluid {
  width: number;
  height: number;
  velX: Float32Array;
  velY: Float32Array;
  velX0: Float32Array;
  velY0: Float32Array;
  density: Float32Array;
  density0: Float32Array;
  pressure: Float32Array;
  divergence: Float32Array;
}

export interface FluidOptions {
  diffusion: number;
  diffusionIterations: number;
  projectIterations: number;
  /** Fraction of velocity lost per second (exponential). */
  velocityDissipation: number;
  /** Fraction of density lost per second (exponential). */
  densityDissipation: number;
}

export function createFluid(width: number, height: number): Fluid {
  const size = width * height;
  const field = () => new Float32Array(size);
  return {
    width,
    height,
    velX: field(),
    velY: field(),
    velX0: field(),
    velY0: field(),
    density: field(),
    density0: field(),
    pressure: field(),
    divergence: field(),
  };
}

const clampIndex = (v: number, max: number) => (v < 0 ? 0 : v > max ? max : v);

/** Gauss–Seidel relaxation of out = (src + a · neighbours) / c. */
function linearSolve(out: Float32Array, src: Float32Array, a: number, c: number, iterations: number, w: number, h: number) {
  const inv = 1 / c;
  for (let k = 0; k < iterations; k++) {
    for (let y = 0; y < h; y++) {
      const row = y * w;
      const up = clampIndex(y - 1, h - 1) * w;
      const down = clampIndex(y + 1, h - 1) * w;
      for (let x = 0; x < w; x++) {
        const left = clampIndex(x - 1, w - 1);
        const right = clampIndex(x + 1, w - 1);
        out[row + x] = (src[row + x] + a * (out[row + left] + out[row + right] + out[up + x] + out[down + x])) * inv;
      }
    }
  }
}

function diffuse(out: Float32Array, src: Float32Array, rate: number, dt: number, iterations: number, w: number, h: number) {
  const a = dt * rate;
  linearSolve(out, src, a, 1 + 4 * a, iterations, w, h);
}

/** Bilinear sample of a field at fractional cell coordinates, clamped to the edges. */
function sampleField(f: Float32Array, x: number, y: number, w: number, h: number) {
  const cx = x < 0 ? 0 : x > w - 1 ? w - 1 : x;
  const cy = y < 0 ? 0 : y > h - 1 ? h - 1 : y;
  const x0 = Math.floor(cx);
  const y0 = Math.floor(cy);
  const x1 = Math.min(x0 + 1, w - 1);
  const y1 = Math.min(y0 + 1, h - 1);
  const tx = cx - x0;
  const ty = cy - y0;
  const top = f[y0 * w + x0] * (1 - tx) + f[y0 * w + x1] * tx;
  const bottom = f[y1 * w + x0] * (1 - tx) + f[y1 * w + x1] * tx;
  return top * (1 - ty) + bottom * ty;
}

/** Semi-Lagrangian advection: each cell takes the value found by tracing its velocity backwards. */
function advect(d: Float32Array, d0: Float32Array, u: Float32Array, v: Float32Array, dt: number, w: number, h: number) {
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const i = y * w + x;
      d[i] = sampleField(d0, x - dt * u[i], y - dt * v[i], w, h);
    }
  }
}

/** Removes divergence so the flow swirls instead of compressing. */
function project(u: Float32Array, v: Float32Array, p: Float32Array, div: Float32Array, iterations: number, w: number, h: number) {
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const i = y * w + x;
      const r = u[y * w + clampIndex(x + 1, w - 1)];
      const l = u[y * w + clampIndex(x - 1, w - 1)];
      const d = v[clampIndex(y + 1, h - 1) * w + x];
      const t = v[clampIndex(y - 1, h - 1) * w + x];
      div[i] = -0.5 * (r - l + d - t);
      p[i] = 0;
    }
  }
  linearSolve(p, div, 1, 4, iterations, w, h);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const i = y * w + x;
      u[i] -= 0.5 * (p[y * w + clampIndex(x + 1, w - 1)] - p[y * w + clampIndex(x - 1, w - 1)]);
      v[i] -= 0.5 * (p[clampIndex(y + 1, h - 1) * w + x] - p[clampIndex(y - 1, h - 1) * w + x]);
    }
  }
}

/** Advances the simulation by `dt` seconds. */
export function stepFluid(f: Fluid, dt: number, o: FluidOptions) {
  const { width: w, height: h, velX, velY, velX0, velY0, density, density0, pressure, divergence } = f;
  velX0.set(velX);
  velY0.set(velY);
  diffuse(velX, velX0, o.diffusion, dt, o.diffusionIterations, w, h);
  diffuse(velY, velY0, o.diffusion, dt, o.diffusionIterations, w, h);
  project(velX, velY, pressure, divergence, o.projectIterations, w, h);
  velX0.set(velX);
  velY0.set(velY);
  advect(velX, velX0, velX0, velY0, dt, w, h);
  advect(velY, velY0, velX0, velY0, dt, w, h);
  project(velX, velY, pressure, divergence, o.projectIterations, w, h);
  density0.set(density);
  advect(density, density0, velX, velY, dt, w, h);

  const keepVelocity = Math.exp(-o.velocityDissipation * dt);
  const keepDensity = Math.exp(-o.densityDissipation * dt);
  for (let i = 0; i < density.length; i++) {
    velX[i] *= keepVelocity;
    velY[i] *= keepVelocity;
    density[i] = density[i] < 0.002 ? 0 : density[i] * keepDensity;
  }
}

/** Adds density and momentum in a soft disc around (x, y). */
export function splatFluid(f: Fluid, x: number, y: number, vx: number, vy: number, radius: number, amount: number) {
  const { width: w, height: h, velX, velY, density } = f;
  const r2 = radius * radius;
  for (let cy = Math.max(0, Math.floor(y - radius)); cy <= Math.min(h - 1, Math.ceil(y + radius)); cy++) {
    for (let cx = Math.max(0, Math.floor(x - radius)); cx <= Math.min(w - 1, Math.ceil(x + radius)); cx++) {
      const d2 = (cx - x) ** 2 + (cy - y) ** 2;
      if (d2 > r2) continue;
      const falloff = 1 - Math.sqrt(d2) / radius;
      const i = cy * w + cx;
      velX[i] += vx * falloff;
      velY[i] += vy * falloff;
      density[i] = Math.min(1, density[i] + amount * falloff);
    }
  }
}

/** Density at fractional cell coordinates. */
export function fluidDensityAt(f: Fluid, x: number, y: number) {
  return sampleField(f.density, x, y, f.width, f.height);
}

export function maxDensity(f: Fluid) {
  let max = 0;
  for (let i = 0; i < f.density.length; i++) if (f.density[i] > max) max = f.density[i];
  return max;
}
