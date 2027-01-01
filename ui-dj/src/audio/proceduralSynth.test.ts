import { describe, expect, it } from "vitest";
import {
  hasForbiddenCopyrightTerm,
  RIGHTS_STATUS_ORIGINAL,
  STYLE_PRESET_IDS,
  STYLE_PRESETS,
  validateStylePresetRights,
} from "@kami-daw/osdk-presets";
import {
  extractStereoPeaks,
  pcmToWavBytes,
  renderProceduralPreset,
} from "./proceduralSynth";

describe("AWAI-5114 procedural multi-layer structural presets", () => {
  it("enforces JUN-1837 original structural preset metadata and prompt hygiene", () => {
    expect(STYLE_PRESETS).toHaveLength(6);
    expect(STYLE_PRESETS.map((p) => p.presetId)).toEqual([...STYLE_PRESET_IDS]);

    const forbiddenSamples = ["choro", "free tempo", "freetempo", "birds", "aniplex", "sony"];
    for (const preset of STYLE_PRESETS) {
      expect(validateStylePresetRights(preset)).toEqual({ ok: true });
      expect(preset.rightsStatus).toBe(RIGHTS_STATUS_ORIGINAL);
      expect(preset.usesCopyrightedSamplesOrMelodies).toBe(false);
      expect(preset.officialEndorsement).toBe(false);
      expect(hasForbiddenCopyrightTerm(preset.generationPromptTemplate)).toBe(false);
      const lowerPrompt = preset.generationPromptTemplate.toLowerCase();
      for (const word of forbiddenSamples) {
        expect(lowerPrompt.includes(word)).toBe(false);
      }
      expect(preset.drumPattern.stepsPerBar).toBe(preset.timeSignature === "3/4" ? 12 : 16);
    }
  });

  it("renders valid, finite, non-silent, non-clipping deterministic stereo PCM for all 6 presets", () => {
    for (const preset of STYLE_PRESETS) {
      const a = renderProceduralPreset({
        presetId: preset.presetId,
        section: "groove",
        bars: 4,
        seed: 5114,
        sampleRate: 16000,
      });
      const b = renderProceduralPreset({
        presetId: preset.presetId,
        section: "groove",
        bars: 4,
        seed: 5114,
        sampleRate: 16000,
      });
      const c = renderProceduralPreset({
        presetId: preset.presetId,
        section: "groove",
        bars: 4,
        seed: 9999,
        sampleRate: 16000,
      });

      expect(a.rightsStatus).toBe(RIGHTS_STATUS_ORIGINAL);
      expect(a.usesCopyrightedSamplesOrMelodies).toBe(false);
      expect(a.officialEndorsement).toBe(false);
      expect(hasForbiddenCopyrightTerm(a.generationPrompt)).toBe(false);

      expect(a.rmsLinear).toBeGreaterThan(0.03);
      expect(a.peakAbs).toBeGreaterThan(0.1);
      expect(a.peakAbs).toBeLessThanOrEqual(0.95);
      expect(a.left.length).toBe(b.left.length);

      let maxAbsDiffSame = 0;
      let allFinite = true;
      for (let i = 0; i < a.left.length; i++) {
        const l = a.left[i];
        const r = a.right[i];
        if (!Number.isFinite(l) || !Number.isFinite(r)) {
          allFinite = false;
          break;
        }
        const dl = Math.abs(l - b.left[i]);
        const dr = Math.abs(r - b.right[i]);
        if (dl > maxAbsDiffSame) maxAbsDiffSame = dl;
        if (dr > maxAbsDiffSame) maxAbsDiffSame = dr;
      }
      expect(allFinite).toBe(true);
      // Strict determinism on identical seed
      expect(maxAbsDiffSame).toBe(0);

      // Click-free boundaries
      expect(Math.abs(a.left[0])).toBeLessThan(0.01);
      expect(Math.abs(a.left[a.left.length - 1])).toBeLessThan(0.01);

      // Distinct output on different seed
      let diff = 0;
      for (let i = 0; i < Math.min(a.left.length, 4000); i += 16) {
        diff += Math.abs(a.left[i] - c.left[i]);
      }
      expect(diff).toBeGreaterThan(0.01);
    }
  }, 15_000);

  it("distinguishes 3/4 vs 4/4 timing, bar counts, and swing percent", () => {
    const waltz = renderProceduralPreset({
      presetId: "chamber-acoustic-waltz",
      section: "groove",
      bpm: 120,
      bars: 4,
      sampleRate: 22050,
      seed: 123,
    });
    const bossa = renderProceduralPreset({
      presetId: "bossa-house-sparkle",
      section: "groove",
      bpm: 120,
      bars: 4,
      sampleRate: 22050,
      seed: 123,
    });
    expect(waltz.timeSignature).toBe("3/4");
    expect(bossa.timeSignature).toBe("4/4");
    expect(waltz.frameCount / bossa.frameCount).toBeCloseTo(3 / 4, 3);

    const bossa8 = renderProceduralPreset({
      presetId: "bossa-house-sparkle",
      section: "groove",
      bpm: 120,
      bars: 8,
      sampleRate: 22050,
      seed: 123,
    });
    expect(bossa8.frameCount).toBe(bossa.frameCount * 2);

    const straight = renderProceduralPreset({
      presetId: "jazz-nu-disco-glide",
      section: "groove",
      bpm: 122,
      swingPercent: 50,
      bars: 4,
      sampleRate: 22050,
      seed: 77,
    });
    const swung = renderProceduralPreset({
      presetId: "jazz-nu-disco-glide",
      section: "groove",
      bpm: 122,
      swingPercent: 58,
      bars: 4,
      sampleRate: 22050,
      seed: 77,
    });
    let delta = 0;
    for (let i = 0; i < straight.left.length; i += 32) {
      delta += Math.abs(straight.left[i] - swung.left[i]);
    }
    expect(delta).toBeGreaterThan(1.0);
  });

  it("shapes section curves measurably between intro/break and drop", () => {
    for (const presetId of ["bossa-house-sparkle", "filtered-french-touch", "chamber-acoustic-waltz"] as const) {
      const intro = renderProceduralPreset({
        presetId,
        section: "intro",
        bars: 4,
        sampleRate: 22050,
        seed: 5114,
      });
      const brk = renderProceduralPreset({
        presetId,
        section: "break",
        bars: 4,
        sampleRate: 22050,
        seed: 5114,
      });
      const drop = renderProceduralPreset({
        presetId,
        section: "drop",
        bars: 4,
        sampleRate: 22050,
        seed: 5114,
      });

      expect(drop.rmsLinear).toBeGreaterThan(intro.rmsLinear);
      expect(drop.rmsLinear).toBeGreaterThan(brk.rmsLinear);
      expect(drop.spectralBrightnessRatio).toBeGreaterThan(0);
      expect(intro.spectralBrightnessRatio).toBeGreaterThanOrEqual(0);
    }
  });

  it("encodes valid stereo 16-bit PCM WAV bytes and normalized peaks", () => {
    const rendered = renderProceduralPreset({
      presetId: "deep-lounge-minimal",
      section: "groove",
      bars: 4,
      sampleRate: 22050,
      seed: 5114,
    });
    const wav = pcmToWavBytes(rendered.left, rendered.right, rendered.sampleRate);
    const view = new DataView(wav.buffer, wav.byteOffset, wav.byteLength);
    expect(String.fromCharCode(wav[0], wav[1], wav[2], wav[3])).toBe("RIFF");
    expect(String.fromCharCode(wav[8], wav[9], wav[10], wav[11])).toBe("WAVE");
    expect(view.getUint16(20, true)).toBe(1);
    expect(view.getUint16(22, true)).toBe(2);
    expect(view.getUint32(24, true)).toBe(22050);
    expect(view.getUint16(34, true)).toBe(16);
    expect(wav.byteLength).toBe(44 + rendered.frameCount * 4);

    const peaks = extractStereoPeaks(rendered.left, rendered.right, 64);
    expect(peaks).toHaveLength(64);
    expect(Math.max(...peaks)).toBeCloseTo(1, 3);
  });
});
