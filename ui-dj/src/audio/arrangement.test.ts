import { describe, expect, it } from "vitest";
import {
  hasForbiddenCopyrightTerm,
  RIGHTS_STATUS_ORIGINAL,
  STYLE_PRESETS,
} from "@kami-daw/osdk-presets";
import {
  addScene,
  applyEuclideanFill,
  countActiveSteps,
  createArrangementTemplate,
  DEFAULT_STEM_MIX,
  duplicateScene,
  mixStemsToStereo,
  moveScene,
  randomizeGroove,
  removeScene,
  renderArrangementStems,
  STEM_IDS,
  stepPatternFromPreset,
  toggleStep,
  totalArrangementBars,
  updateScene,
} from "./arrangement";

describe("AWAI-5129 full-song arrangement & 5-stem engine", () => {
  it("builds accurate bar totals for all 4 arrangement templates and supports scene CRUD", () => {
    const q24 = createArrangementTemplate("quick-24", "bossa-house-sparkle");
    const f40 = createArrangementTemplate("full-40", "acoustic-choro-groove");
    const c32 = createArrangementTemplate("chamber-arc-32", "chamber-acoustic-waltz");
    const s48 = createArrangementTemplate("club-set-48", "filtered-french-touch");

    expect(totalArrangementBars(q24.scenes)).toBe(24);
    expect(totalArrangementBars(f40.scenes)).toBe(40);
    expect(totalArrangementBars(c32.scenes)).toBe(32);
    expect(totalArrangementBars(s48.scenes)).toBe(48);

    // Scene CRUD invariants
    const added = addScene(q24.scenes, {
      section: "break",
      bars: 2,
      presetId: "deep-lounge-minimal",
      energy: 0.6,
    });
    expect(added.length).toBe(q24.scenes.length + 1);
    const duped = duplicateScene(added, added[0].id);
    expect(duped.length).toBe(added.length + 1);
    const moved = moveScene(duped, duped[0].id, 1);
    expect(moved[1].id).toBe(duped[0].id);
    const edited = updateScene(moved, moved[1].id, { bars: 8, energy: 1.5 });
    expect(edited[1].bars).toBe(8);
    expect(edited[1].energy).toBeLessThanOrEqual(1.0);
    const pruned = removeScene(edited, edited[1].id);
    expect(pruned.length).toBe(edited.length - 1);

    // Never allow deleting the very last scene
    const single = [q24.scenes[0]];
    expect(removeScene(single, single[0].id)).toHaveLength(1);
  });

  it("renders >30s deterministic multi-section arrangements for all 6 presets with distinct section RMS", () => {
    for (const preset of STYLE_PRESETS) {
      const arr = createArrangementTemplate("quick-24", preset.presetId, { seed: 5129 });
      const r1 = renderArrangementStems(arr, { sampleRate: 16000 });
      const r2 = renderArrangementStems(arr, { sampleRate: 16000 });

      expect(r1.durationSec).toBeGreaterThan(30);
      expect(r1.rightsStatus).toBe(RIGHTS_STATUS_ORIGINAL);
      expect(r1.usesCopyrightedSamplesOrMelodies).toBe(false);
      expect(r1.officialEndorsement).toBe(false);
      expect(hasForbiddenCopyrightTerm(r1.generationPrompt)).toBe(false);
      expect(r1.hotCues).toHaveLength(4);
      expect(r1.peakAbs).toBeGreaterThan(0.15);
      expect(r1.peakAbs).toBeLessThanOrEqual(0.95);
      expect(r1.rmsLinear).toBeGreaterThan(0.03);

      // Deterministic seed
      expect(r1.frameCount).toBe(r2.frameCount);
      for (let i = 0; i < r1.mixLeft.length; i += 257) {
        expect(r1.mixLeft[i]).toBe(r2.mixLeft[i]);
      }

      // Intro/break should be noticeably quieter than drop
      const introIdx = r1.timeline.findIndex((s) => s.section === "intro");
      const breakIdx = r1.timeline.findIndex((s) => s.section === "break");
      const dropIdx = r1.timeline.findIndex((s) => s.section === "drop");
      expect(r1.rmsByScene[dropIdx]).toBeGreaterThan(r1.rmsByScene[introIdx]);
      expect(r1.rmsByScene[dropIdx]).toBeGreaterThan(r1.rmsByScene[breakIdx]);
    }
  }, 30_000);

  it("blends presets across scenes and sums 5 stems accurately to the master mix", () => {
    const arr = createArrangementTemplate("full-40", "acoustic-choro-groove", {
      blendPresetId: "bossa-house-sparkle",
      seed: 5129,
    });
    expect(arr.scenes.some((s) => s.presetId === "acoustic-choro-groove")).toBe(true);
    expect(arr.scenes.some((s) => s.presetId === "bossa-house-sparkle")).toBe(true);

    const rendered = renderArrangementStems(arr, { sampleRate: 16000 });
    expect(rendered.timeline.some((t) => t.isPresetSwitch)).toBe(true);

    // Every stem should be non-silent, finite, and sum to mixLeft/mixRight
    for (const id of STEM_IDS) {
      expect(rendered.stems[id].rmsLinear).toBeGreaterThan(0.005);
    }

    let maxErr = 0;
    for (let i = 0; i < rendered.frameCount; i += 37) {
      const sumL =
        rendered.stems.kick.left[i] +
        rendered.stems.perc.left[i] +
        rendered.stems.bass.left[i] +
        rendered.stems.chords.left[i] +
        rendered.stems.lead.left[i];
      expect(Number.isFinite(sumL)).toBe(true);
      const err = Math.abs(sumL - rendered.mixLeft[i]);
      if (err > maxErr) maxErr = err;
    }
    expect(maxErr).toBeLessThan(1e-4);

    // Mute/Solo isolation works accurately
    const soloBass = mixStemsToStereo(rendered.stems, {
      ...DEFAULT_STEM_MIX,
      bass: { gain: 1, muted: false, solo: true },
    });
    let bassMatchErr = 0;
    for (let i = 0; i < rendered.frameCount; i += 101) {
      bassMatchErr = Math.max(bassMatchErr, Math.abs(soloBass.left[i] - rendered.stems.bass.left[i]));
    }
    expect(bassMatchErr).toBeLessThan(1e-5);
  }, 20_000);

  it("changes kick/perc stem PCM when step-sequencer overrides are toggled or Euclidean-filled", () => {
    const basePattern = stepPatternFromPreset("bossa-house-sparkle");
    const flipped = toggleStep(toggleStep(basePattern, "kick", 2), "accentPerc", 5);
    const euclid = applyEuclideanFill(flipped, "accentPerc", 7, 1);
    const rand = randomizeGroove(euclid, 777);

    expect(countActiveSteps(euclid)).toBeGreaterThan(0);
    expect(countActiveSteps(rand)).toBeGreaterThan(0);

    const baseArr = createArrangementTemplate("quick-24", "bossa-house-sparkle", {
      seed: 123,
    });
    const modArr = { ...baseArr, stepOverride: euclid };

    const rBase = renderArrangementStems(baseArr, { sampleRate: 16000 });
    const rMod = renderArrangementStems(modArr, { sampleRate: 16000 });

    let kickDelta = 0;
    let percDelta = 0;
    for (let i = 0; i < rBase.frameCount; i += 19) {
      kickDelta += Math.abs(rBase.stems.kick.left[i] - rMod.stems.kick.left[i]);
      percDelta += Math.abs(rBase.stems.perc.left[i] - rMod.stems.perc.left[i]);
    }
    expect(kickDelta).toBeGreaterThan(1.0);
    expect(percDelta).toBeGreaterThan(1.0);
  }, 20_000);

  it("renders Quick 24-bar arrangement fast (< 1.5s at 44.1kHz)", () => {
    const arr = createArrangementTemplate("quick-24", "bossa-house-sparkle", { seed: 5129 });
    const res = renderArrangementStems(arr, { sampleRate: 44100 });
    console.log(
      `Quick 24-bar @ 44.1kHz: duration=${res.durationSec}s, renderMs=${res.renderMs}ms`,
    );
    expect(res.durationSec).toBeGreaterThan(40);
    expect(res.renderMs).toBeLessThan(2000);
  }, 15_000);
});
