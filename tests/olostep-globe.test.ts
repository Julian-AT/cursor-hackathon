import { describe, expect, it } from "vitest";
import { cellHash, edgeGlyph, isLand, maskCell, pingWeight, sampleGlobe, sweepWeight } from "@/components/olostep/globe";

describe("isLand", () => {
  it.each([
    ["central Africa", 20, 0],
    ["the central United States", -100, 40],
    ["central Australia", 135, -25],
    ["Antarctica", 0, -85],
  ])("finds land in %s", (_, lon, lat) => {
    expect(isLand(lon, lat)).toBe(true);
  });

  it.each([
    ["the mid Atlantic", -30, 0],
    ["the central Pacific", -150, 0],
    ["the Indian Ocean", 80, -30],
  ])("finds water in %s", (_, lon, lat) => {
    expect(isLand(lon, lat)).toBe(false);
  });

  it("wraps longitude around the date line", () => {
    expect(maskCell(181, 0).col).toBe(maskCell(-179, 0).col);
    expect(maskCell(-540, 0).col).toBe(maskCell(180, 0).col);
  });

  it("clamps latitude to the poles", () => {
    expect(maskCell(0, 95).row).toBe(0);
    expect(maskCell(0, -95).row).toBe(89);
  });
});

describe("sampleGlobe", () => {
  it("returns null off the disc", () => {
    expect(sampleGlobe(0.8, 0.8, 0, 0)).toBeNull();
  });

  it("looks at 0°, 0° from the centre with no rotation or tilt", () => {
    const sample = sampleGlobe(0, 0, 0, 0);
    expect(sample?.lon).toBeCloseTo(0);
    expect(sample?.lat).toBeCloseTo(0);
  });

  it("puts east on the right and north at the top", () => {
    expect(sampleGlobe(1, 0, 0, 0)?.lon).toBeCloseTo(90);
    expect(sampleGlobe(0, 1, 0, 0)?.lat).toBeCloseTo(90);
  });

  it("drifts the surface left to right as it rotates", () => {
    const later = sampleGlobe(0, 0, Math.PI / 2, 0);
    expect(later?.lon).toBeCloseTo(-90);
  });

  it("leans the north pole toward the viewer when tilted", () => {
    expect(sampleGlobe(0, 0, 0, 0.4)?.lat).toBeGreaterThan(20);
  });

  it("lights the upper left more than the lower right", () => {
    const lit = sampleGlobe(-0.5, 0.5, 0, 0);
    const dark = sampleGlobe(0.5, -0.5, 0, 0);
    expect(lit?.light ?? 0).toBeGreaterThan(dark?.light ?? 1);
  });
});

describe("edgeGlyph", () => {
  it("runs along the edge, across the gradient", () => {
    expect(edgeGlyph(1, 0)).toBe("|");
    expect(edgeGlyph(0, 1)).toBe("-");
    expect(edgeGlyph(1, 1)).toBe("/");
    expect(edgeGlyph(1, -1)).toBe("\\");
  });
});

describe("sweepWeight", () => {
  it("is zero off the disc", () => {
    expect(sweepWeight(1, 1, 0, 0.14)).toBe(0);
  });

  it("crosses the centre of the face at phase 0 and is behind the globe at phase pi", () => {
    expect(sweepWeight(0, 0, 0, 0.14)).toBeCloseTo(1, 5);
    expect(sweepWeight(0, 0, Math.PI, 0.14)).toBe(0);
  });

  it("falls off away from the band", () => {
    const near = sweepWeight(0.05, -0.02, 0, 0.14);
    const far = sweepWeight(0.6, -0.3, 0, 0.14);
    expect(near).toBeGreaterThan(far);
    expect(far).toBeLessThan(0.01);
  });

  it("moves across the face as the phase advances", () => {
    expect(sweepWeight(0, 0, 0.5, 0.14)).toBeLessThan(0.1);
    const peaks = [-0.5, 0.5].map((phase) => {
      let best = { u: 0, weight: 0 };
      for (let u = -0.95; u <= 0.95; u += 0.01) {
        const weight = sweepWeight(u, 0, phase, 0.14);
        if (weight > best.weight) best = { u, weight };
      }
      return best.u;
    });
    expect(peaks[0]).not.toBeCloseTo(peaks[1], 1);
  });

  it("stays within [0, 1]", () => {
    for (let phase = 0; phase < 2 * Math.PI; phase += 0.3) {
      for (let u = -1; u <= 1; u += 0.1) {
        const weight = sweepWeight(u, 0.2, phase, 0.14);
        expect(weight).toBeGreaterThanOrEqual(0);
        expect(weight).toBeLessThanOrEqual(1);
      }
    }
  });
});

describe("cellHash", () => {
  it("is deterministic and within [0, 1)", () => {
    for (let a = 0; a < 200; a++) {
      const value = cellHash(a, 7);
      expect(value).toBe(cellHash(a, 7));
      expect(value).toBeGreaterThanOrEqual(0);
      expect(value).toBeLessThan(1);
    }
  });

  it("spreads values across the range", () => {
    const values = Array.from({ length: 4000 }, (_, i) => cellHash(i, 3));
    const mean = values.reduce((sum, value) => sum + value, 0) / values.length;
    expect(mean).toBeGreaterThan(0.45);
    expect(mean).toBeLessThan(0.55);
  });
});

describe("pingWeight", () => {
  it("is deterministic", () => {
    expect(pingWeight(42, 3.3, 1.1, 0.5)).toBe(pingWeight(42, 3.3, 1.1, 0.5));
  });

  it("never pings at rate 0 and stays within [0, 1]", () => {
    for (let cell = 0; cell < 500; cell++) {
      expect(pingWeight(cell, 5.5, 1.1, 0)).toBe(0);
      const weight = pingWeight(cell, 5.5, 1.1, 1);
      expect(weight).toBeGreaterThanOrEqual(0);
      expect(weight).toBeLessThanOrEqual(1);
    }
  });

  it("lights roughly `rate` of the cells at a time", () => {
    const cells = 20000;
    let lit = 0;
    for (let cell = 0; cell < cells; cell++) if (pingWeight(cell, 12.34, 1.1, 0.01) > 0) lit++;
    expect(lit / cells).toBeGreaterThan(0.005);
    expect(lit / cells).toBeLessThan(0.02);
  });

  it("rises quickly and fades out within one slot", () => {
    const cell = 7;
    const slotStart = -cellHash(cell, -1);
    expect(pingWeight(cell, slotStart + 0.12, 1, 1)).toBeCloseTo(0.88 ** 2, 5);
    expect(pingWeight(cell, slotStart + 0.99, 1, 1)).toBeLessThan(0.001);
  });
});
