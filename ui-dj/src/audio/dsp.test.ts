import { describe, expect, it } from "vitest";
import {
  bpmSyncRate,
  buildFeatureSnapshot,
  buildStylePrompt,
  camelotCompatibility,
  clampDurationSec,
  compatibleCamelotCodes,
  containsImpersonationCue,
  containsSecret,
  detectTransition,
  deterministicSeed,
  equalPowerGains,
  estimateBpm,
  estimateKey,
  keyToCamelot,
  planDeckTransition,
  proposeGeneration,
  rmsLinear,
  rmsToDbfs,
  sanitizeStylePrompt,
  spectralFeatures,
  validLoopbackBridgeUrl,
} from "./dsp";

describe("DSP parity with listen.cljk", () => {
  it("computes RMS linear and dBFS clamping", () => {
    expect(rmsLinear([])).toBe(0);
    expect(rmsLinear([0.5, -0.5, 0.5, -0.5])).toBeCloseTo(0.5, 6);
    expect(rmsToDbfs(0)).toBe(-96);
    expect(rmsToDbfs(1)).toBeCloseTo(0, 5);
    expect(rmsToDbfs(0.1)).toBeCloseTo(-20, 5);
  });

  it("extracts spectral centroid, band ratios, chroma, and 32-bin spectrum", () => {
    const mags = new Array<number>(128).fill(0);
    mags[5] = 1.0; // low freq ~ 860 Hz at 44100/256
    const feat = spectralFeatures(mags, 44100, 256);
    expect(feat.spectralCentroidHz).toBeGreaterThan(700);
    expect(feat.bandLow + feat.bandMid + feat.bandHigh).toBeCloseTo(1, 2);
    expect(feat.chroma.length).toBe(12);
    expect(feat.spectrum32.length).toBe(32);
  });

  it("estimates steady 120 BPM and preserves null/unmeasured when irregular or sparse", () => {
    const steady = [0.0, 0.5, 1.0, 1.5, 2.0, 2.5, 3.0];
    const est = estimateBpm(steady);
    expect(est.epistemicStatus).toBe("hypothesis");
    expect(est.value).toBeCloseTo(120, 1);
    expect(est.confidence).toBeGreaterThanOrEqual(0.45);

    const sparse = estimateBpm([0.0, 0.5, 1.0]);
    expect(sparse.value).toBeNull();
    expect(sparse.epistemicStatus).toBe("unmeasured");

    const chaotic = estimateBpm([0.0, 0.21, 0.99, 1.22, 2.34, 2.55, 3.81]);
    expect(chaotic.value).toBeNull();
    expect(chaotic.epistemicStatus).toBe("unmeasured");
  });

  it("estimates key heuristically and maps Camelot wheel compatibility", () => {
    const dMinorChroma = [0, 0, 1.0, 0, 0, 0.85, 0, 0, 0, 0.75, 0.3, 0];
    const key = estimateKey(dMinorChroma);
    expect(key.label).toBe("D minor");
    expect(key.epistemicStatus).toBe("hypothesis");
    expect(keyToCamelot("D minor")?.code).toBe("7A");
    expect(compatibleCamelotCodes("7A")).toEqual(["7A", "6A", "8A", "7B"]);
    expect(camelotCompatibility("7A", "8A")).toBe("adjacent");
    expect(camelotCompatibility("7A", "7B")).toBe("relative");
    expect(camelotCompatibility("7A", "2B")).toBe("energy-jump");

    const silent = estimateKey(new Array(12).fill(0));
    expect(silent.label).toBeNull();
    expect(silent.epistemicStatus).toBe("unmeasured");
  });

  it("detects energy/spectral transitions and ignores silence-to-silence", () => {
    const silentA = buildFeatureSnapshot({ rmsLinear: 0.0001, spectralCentroidHz: 500 });
    const silentB = buildFeatureSnapshot({ rmsLinear: 0.0002, spectralCentroidHz: 1800 });
    expect(detectTransition(silentA, silentB).detected).toBe(false);

    const low = buildFeatureSnapshot({ rmsLinear: 0.05, spectralCentroidHz: 600 });
    const high = buildFeatureSnapshot({ rmsLinear: 0.35, spectralCentroidHz: 2400 });
    const alert = detectTransition(low, high);
    expect(alert.detected).toBe(true);
    expect(alert.severity).toBe("major");
    expect(alert.reasons).toContain("energy-rise");
    expect(alert.reasons).toContain("brightness-rise");
  });

  it("produces deterministic artist-free, secret-free proposals with rawAudioBytesSent=0", () => {
    const snap = buildFeatureSnapshot({
      rmsLinear: 0.18,
      spectralCentroidHz: 1200,
      bandLow: 0.6,
      bandMid: 0.25,
      bandHigh: 0.15,
      chroma: [0, 0, 1.0, 0, 0, 0.85, 0, 0, 0, 0.75, 0.3, 0],
      onsetTimesSec: [0, 0.5, 1, 1.5, 2, 2.5],
      windowSec: 3.0,
    });
    const p1 = proposeGeneration(snap);
    const p2 = proposeGeneration(snap);
    expect(p1.seed).toBe(deterministicSeed(snap));
    expect(p1.seed).toBe(p2.seed);
    expect(p1.stylePrompt).toBe(buildStylePrompt(snap));
    expect(p1.rawAudioBytesSent).toBe(0);
    expect(p1.egressMode).toBe("egress-off");
    expect(p1.epistemicStatus).toBe("hypothesis");

    expect(containsImpersonationCue("in the style of Daft Punk")).toBe(true);
    expect(sanitizeStylePrompt("in the style of Famous Artist\n\x07")).not.toMatch(/Famous/);
    expect(sanitizeStylePrompt("choro birds freetempo groove")).not.toMatch(/choro|birds|freetempo/i);
    expect(p1.rightsStatus).toBe("original-structural-preset");
    expect(p1.usesCopyrightedSamplesOrMelodies).toBe(false);
    expect(p1.officialEndorsement).toBe(false);
    expect(containsSecret("sk-proj-1234567890abcdefghijklmnop")).toBe(true);
    expect(sanitizeStylePrompt("sk-proj-1234567890abcdefghijklmnop")).not.toMatch(/sk-proj/);
    expect(clampDurationSec(1)).toBe(4);
    expect(clampDurationSec(99)).toBe(30);
  });

  it("preserves exact equal-power crossfade endpoints and unity power", () => {
    expect(equalPowerGains(0)).toEqual({ deckA: 1, deckB: 0 });
    expect(equalPowerGains(1)).toEqual({ deckA: 0, deckB: 1 });
    for (const pos of [0.1, 0.25, 0.5, 0.75, 0.9]) {
      const g = equalPowerGains(pos);
      expect(g.deckA * g.deckA + g.deckB * g.deckB).toBeCloseTo(1, 8);
    }
  });

  it("clamps BPM sync rate to [0.75, 1.35] and defaults safely when missing", () => {
    expect(bpmSyncRate(null, 120)).toBe(1.0);
    expect(bpmSyncRate(120, null)).toBe(1.0);
    expect(bpmSyncRate(120, 126)).toBeCloseTo(1.05, 3);
    expect(bpmSyncRate(180, 90)).toBe(0.75);
    expect(bpmSyncRate(80, 160)).toBe(1.35);

    const snap = buildFeatureSnapshot({ rmsLinear: 0.1 });
    const prop = proposeGeneration(snap);
    const plan = planDeckTransition(snap, prop);
    expect(plan.rawAudioBytesSent).toBe(0);
    expect(plan.crossfadeCurve).toBe("equal-power");
  });

  it("validates loopback bridge URLs and refuses port 8788", () => {
    expect(validLoopbackBridgeUrl("http://127.0.0.1:18791/generate")).toBe(true);
    expect(validLoopbackBridgeUrl("http://localhost:18791/generate")).toBe(true);
    expect(validLoopbackBridgeUrl("http://127.0.0.1:8788/generate")).toBe(false);
    expect(validLoopbackBridgeUrl("https://evil.example.com/generate")).toBe(false);
    expect(validLoopbackBridgeUrl("http://0.0.0.0:18791/generate")).toBe(false);
  });
});
