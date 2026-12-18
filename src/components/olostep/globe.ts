import { LAND_MASK_HEIGHT, LAND_MASK_ROWS, LAND_MASK_WIDTH } from "./land-mask";

export type GlobeSample = {
  lon: number;
  lat: number;
  /** Lambert light in [0, 1]: 1 faces the light, 0 is the dark side. */
  light: number;
  /** Specular highlight toward the viewer, in [0, 0.5]. */
  glint: number;
};

const LIGHT = normalize([-0.45, 0.5, 0.74]);

function normalize([x, y, z]: readonly [number, number, number]): [number, number, number] {
  const length = Math.hypot(x, y, z);
  return [x / length, y / length, z / length];
}

/** The land mask cell for a longitude and latitude in degrees. Longitude wraps; latitude clamps to the poles. */
export function maskCell(lon: number, lat: number): { col: number; row: number } {
  const wrapped = (((lon + 180) % 360) + 360) % 360;
  const col = Math.min(LAND_MASK_WIDTH - 1, Math.floor((wrapped / 360) * LAND_MASK_WIDTH));
  const row = Math.min(LAND_MASK_HEIGHT - 1, Math.max(0, Math.floor(((90 - lat) / 180) * LAND_MASK_HEIGHT)));
  return { col, row };
}

export function isLand(lon: number, lat: number): boolean {
  const { col, row } = maskCell(lon, lat);
  const digit = Number.parseInt(LAND_MASK_ROWS[row][col >> 2], 16);
  return ((digit >> (3 - (col & 3))) & 1) === 1;
}

/**
 * The point of the globe seen at screen position (u, v) on the unit disc, u to the right and v up.
 * `rotation` (radians) turns the globe eastward, so the surface drifts left to right as it grows;
 * `tilt` (radians) leans the north pole toward the viewer. Returns null off the disc.
 */
export function sampleGlobe(u: number, v: number, rotation: number, tilt: number): GlobeSample | null {
  const r2 = u * u + v * v;
  if (r2 > 1) return null;
  const z = Math.sqrt(1 - r2);

  const worldY = v * Math.cos(tilt) + z * Math.sin(tilt);
  const worldZ = z * Math.cos(tilt) - v * Math.sin(tilt);

  const lat = (Math.asin(Math.max(-1, Math.min(1, worldY))) * 180) / Math.PI;
  const rawLon = ((Math.atan2(u, worldZ) - rotation) * 180) / Math.PI;
  const lon = ((((rawLon + 180) % 360) + 360) % 360) - 180;
  const facing = u * LIGHT[0] + v * LIGHT[1] + z * LIGHT[2];
  const light = Math.max(0, facing);
  const reflectedZ = 2 * facing * z - LIGHT[2];
  const glint = 0.5 * Math.max(0, reflectedZ) ** 24;

  return { lon, lat, light, glint };
}

/** The ASCII stroke that runs along an edge whose gradient is (gx, gy), screen y pointing down. */
export function edgeGlyph(gx: number, gy: number): "-" | "/" | "|" | "\\" {
  const angle = ((((Math.atan2(-gy, gx) * 180) / Math.PI + 90) % 180) + 180) % 180;
  if (angle < 22.5 || angle >= 157.5) return "-";
  if (angle < 67.5) return "/";
  if (angle < 112.5) return "|";
  return "\\";
}

const SWEEP_AXIS = normalize([0.5, 1, 0]);
const SWEEP_A = normalize([SWEEP_AXIS[1], -SWEEP_AXIS[0], 0]);
const SWEEP_B: [number, number, number] = [
  SWEEP_A[1] * SWEEP_AXIS[2] - SWEEP_A[2] * SWEEP_AXIS[1],
  SWEEP_A[2] * SWEEP_AXIS[0] - SWEEP_A[0] * SWEEP_AXIS[2],
  SWEEP_A[0] * SWEEP_AXIS[1] - SWEEP_A[1] * SWEEP_AXIS[0],
];

/**
 * How strongly the light band covers screen position (u, v) on the unit disc, in [0, 1].
 * The band is a half great circle (a meridian around a tilted axis on the limb) on the sphere's surface,
 * fading out toward the axis poles so it never pools where the meridians meet;
 * `phase` (radians) turns it once around the axis, so it crosses the visible face for half a turn
 * and passes behind the globe for the other half. `width` is the band's falloff on the unit sphere.
 */
export function sweepWeight(u: number, v: number, phase: number, width: number): number {
  const r2 = u * u + v * v;
  if (r2 > 1) return 0;
  const z = Math.sqrt(1 - r2);
  const cos = Math.cos(phase);
  const sin = Math.sin(phase);
  const dot = (w: readonly [number, number, number]) => u * w[0] + v * w[1] + z * w[2];
  const offPlane = cos * dot(SWEEP_A) + sin * dot(SWEEP_B);
  const along = cos * dot(SWEEP_B) - sin * dot(SWEEP_A);
  if (along <= 0) return 0;
  const ends = Math.min(1, along / 0.55);
  return Math.exp(-((offPlane / width) ** 2)) * ends * ends * (3 - 2 * ends);
}

/** A deterministic pseudo-random number in [0, 1) for a pair of integers. */
export function cellHash(a: number, b: number): number {
  let h = Math.imul(a ^ 0x9e3779b9, 0x85ebca6b) ^ Math.imul(b + 0x632be5ab, 0xc2b2ae35);
  h ^= h >>> 15;
  h = Math.imul(h, 0x2c1b3c6d);
  h ^= h >>> 12;
  h = Math.imul(h, 0x297a2d39);
  h ^= h >>> 15;
  return (h >>> 0) / 4294967296;
}

/**
 * How brightly `cell` pings at `seconds`, in [0, 1]. Each cell runs its own staggered clock of
 * `slotSeconds`-long slots and lights up in a slot with probability `rate`: a quick rise, then a fade.
 */
export function pingWeight(cell: number, seconds: number, slotSeconds: number, rate: number): number {
  const clock = seconds / slotSeconds + cellHash(cell, -1);
  const slot = Math.floor(clock);
  if (cellHash(cell, slot) >= rate) return 0;
  const progress = clock - slot;
  return Math.min(1, progress / 0.12) * (1 - progress) ** 2;
}
