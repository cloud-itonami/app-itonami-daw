import { describe, expect, it } from "vitest";
import { ListeningSession, StructuralStylePreset } from "@kami-daw/osdk-sdk";
import {
  computeValidationDigest,
  createLocalOsdkRuntime,
  seedCanonicalStylePresets,
} from "./localClient";

describe("localClient Foundry v2 adapter", () => {
  it("runs VALIDATE_ONLY -> VALIDATE_AND_EXECUTE and exposes objects via @osdk/client", async () => {
    const rt = createLocalOsdkRuntime();
    const now = new Date().toISOString();
    const sessionParams = {
      entityId: "sess-test-1",
      workspaceSessionId: "ws-local",
      sourceMode: "room-loop",
      isActive: true,
      startedAt: now,
      createdAt: now,
      egressPermitted: false,
      rawAudioBytesSent: 0,
      governanceStatus: "recorded",
    };
    const res = await rt.executeTwoPhaseAction("start-listening-session", sessionParams);
    expect(res.ok).toBe(true);
    expect(res.receipt?.rawAudioBytesSent).toBe(0);
    expect(res.receipt?.egressPermitted).toBe(false);
    expect(res.receipt?.validationDigest).toMatch(/^[0-9a-f]{64}$/);

    // Duplicate PK rejected fail-closed
    const dup = await rt.executeTwoPhaseAction("start-listening-session", sessionParams);
    expect(dup.ok).toBe(false);
    expect(dup.reason).toMatch(/Duplicate/);

    // Fetch via real @osdk/client object set loader
    const page = await rt.client(ListeningSession).fetchPage();
    expect(page.data.length).toBe(1);
    expect(page.data[0].entityId).toBe("sess-test-1");
  });

  it("fails closed on rawAudioBytesSent !== 0, egressPermitted === true, and secrets", async () => {
    const rt = createLocalOsdkRuntime();
    const now = new Date().toISOString();
    const base = {
      entityId: "snap-bad-1",
      listeningSessionId: "sess-1",
      bpmStatus: "unmeasured",
      keyStatus: "unmeasured",
      rmsLinear: 0.1,
      rmsDbfs: -20,
      spectralCentroidHz: 800,
      observedAt: now,
      createdAt: now,
      governanceStatus: "recorded",
    };

    const rawAudioRes = await rt.executeTwoPhaseAction("record-audio-feature-snapshot", {
      ...base,
      egressPermitted: false,
      rawAudioBytesSent: 512,
    });
    expect(rawAudioRes.ok).toBe(false);
    expect(rawAudioRes.reason).toMatch(/rawAudioBytesSent/);

    const egressRes = await rt.executeTwoPhaseAction("record-audio-feature-snapshot", {
      ...base,
      egressPermitted: true,
      rawAudioBytesSent: 0,
    });
    expect(egressRes.ok).toBe(false);
    expect(egressRes.reason).toMatch(/egressPermitted/);

    const secretRes = await rt.executeTwoPhaseAction("propose-generation", {
      entityId: "prop-bad-1",
      featureSnapshotId: "snap-1",
      stylePrompt: "leak sk-proj-1234567890abcdefghijklmnop",
      durationSec: 8,
      egressMode: "egress-off",
      energy: 0.5,
      epistemicStatus: "hypothesis",
      model: "musicgen-small",
      seed: 123,
      createdAt: now,
      egressPermitted: false,
      rawAudioBytesSent: 0,
      governanceStatus: "recorded",
    });
    expect(secretRes.ok).toBe(false);
    expect(secretRes.reason).toMatch(/ADR-0093/);
  });

  it("computes identical SHA-256 validation digests ignoring executionMode/validationDigest", async () => {
    const d1 = await computeValidationDigest({ a: 1, b: "x", executionMode: "VALIDATE_ONLY" });
    const d2 = await computeValidationDigest({ b: "x", a: 1, validationDigest: "old" });
    expect(d1).toBe(d2);
    expect(d1).toHaveLength(64);
  });

  it("unwraps nested filter objectSets on loadObjectsMultipleObjectTypes", async () => {
    const rt = createLocalOsdkRuntime();
    const now = new Date().toISOString();
    await rt.executeTwoPhaseAction("start-listening-session", {
      entityId: "sess-filter-1",
      workspaceSessionId: "ws-local",
      sourceMode: "room-loop",
      isActive: true,
      startedAt: now,
      createdAt: now,
      egressPermitted: false,
      rawAudioBytesSent: 0,
      governanceStatus: "recorded",
    });
    await rt.executeTwoPhaseAction("start-listening-session", {
      entityId: "sess-filter-2",
      workspaceSessionId: "ws-local",
      sourceMode: "microphone",
      isActive: true,
      startedAt: now,
      createdAt: now,
      egressPermitted: false,
      rawAudioBytesSent: 0,
      governanceStatus: "recorded",
    });

    const filtered = await rt
      .client(ListeningSession)
      .where({ sourceMode: { $eq: "microphone" } })
      .fetchPage();
    expect(filtered.data.map((r) => r.entityId)).toEqual(["sess-filter-2"]);
  });

  it("seeds all 6 canonical structural style presets and rejects copyright violations", async () => {
    const rt = createLocalOsdkRuntime();
    await seedCanonicalStylePresets(rt);
    await seedCanonicalStylePresets(rt); // idempotent on StrictMode double mount
    const snap = rt.getSnapshot();
    expect(snap.recordsByType.StructuralStylePreset).toHaveLength(6);

    const page = await rt.client(StructuralStylePreset).fetchPage();
    expect(page.data).toHaveLength(6);
    for (const row of page.data) {
      expect(row.rightsStatus).toBe("original-structural-preset");
      expect(row.usesCopyrightedSamplesOrMelodies).toBe(false);
      expect(row.officialEndorsement).toBe(false);
    }

    const bad = await rt.executeTwoPhaseAction("register-style-preset", {
      entityId: "bad-preset",
      presetId: "bad",
      labelJa: "NG",
      labelEn: "NG",
      family: "club-house",
      timeSignature: "4/4",
      bpmMin: 120,
      bpmMax: 124,
      defaultBpm: 122,
      swingPercent: 54,
      preferredCamelotKeys: "8A",
      rightsStatus: "original-structural-preset",
      usesCopyrightedSamplesOrMelodies: true,
      officialEndorsement: false,
      generationPromptTemplate: "generic groove",
      egressPermitted: false,
      rawAudioBytesSent: 0,
      governanceStatus: "recorded",
      createdAt: new Date().toISOString(),
    });
    expect(bad.ok).toBe(false);
    expect(bad.reason).toMatch(/JUN-1837/);
  });
});
