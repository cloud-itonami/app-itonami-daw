import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, it } from "node:test";
import { ACTION_BINDINGS, CROSS_ONTOLOGY_MODE, ONTOLOGY_RID, type ActionApiName } from "./constants.mts";
import { computeValidationDigest, createDomainOsdkRuntime, getSchemaSummary } from "./runtime.mts";
import {
  RIGHTS_STATUS_ORIGINAL,
  STYLE_PRESETS,
  hasForbiddenCopyrightTerm,
  validateStylePresetRights,
} from "./style-presets.mts";

const osdkDir = import.meta.dirname;

describe("cloud-itonami/app-itonami-daw Palantir OSDK & Kotoba OaC", () => {
  it("matches compiled ontology IR, generated SDK manifest, and Kotoba OaC companion", () => {
    const manifest = JSON.parse(readFileSync(join(osdkDir, "sdk-manifest.json"), "utf8")) as {
      ontologyRid: string;
      ontologySha256: string;
      sdkTreeSha256: string;
      fileCount: number;
    };
    const summary = getSchemaSummary();

    assert.equal(manifest.ontologyRid, ONTOLOGY_RID);
    assert.match(manifest.ontologySha256, /^[0-9a-f]{64}$/);
    assert.match(manifest.sdkTreeSha256, /^[0-9a-f]{64}$/);
    assert.ok(manifest.fileCount >= 6);
    assert.ok(summary.objectTypes.length >= 3);
    assert.ok(summary.actionTypes.length >= 3);
    assert.ok(summary.linkTypes.length >= 2);
    assert.equal(summary.kotobaOacPresent, true);

    const oacTxt = readFileSync(join(osdkDir, "ontology.oac.kotoba"), "utf8");
    assert.match(oacTxt, /\(:schema-version "kotoba\/oac\/v1"\)/);

    if (CROSS_ONTOLOGY_MODE) {
      assert.equal(summary.interfaceTypes.length, 0, "Zero duplicate local interfaces in cross-ontology mode");
      assert.ok(summary.importedInterfaceTypes.includes("gov.DomainGovernedArtifact"));
      assert.ok(summary.importedObjectTypes.includes("gov.RepositoryAnchor"));
      assert.ok(summary.crossOntologyLinks.length >= 2, "Expected >= 2 cross-ontology defineLinks");
      assert.equal(summary.docsManifestPresent, true);
      assert.match(oacTxt, /\(:imports \[/);
    }
  });

  it("enforces VALIDATE_ONLY -> VALIDATE_AND_EXECUTE and Green-Cross fail-closed", () => {
    const runtime = createDomainOsdkRuntime();
    const firstAction = Object.keys(ACTION_BINDINGS)[0] as ActionApiName;
    const binding = ACTION_BINDINGS[firstAction];

    // Reject missing primary key fail-closed
    const badPk = runtime.executeAction(firstAction, "VALIDATE_ONLY", { egressPermitted: false });
    assert.equal(badPk.ok, false);

    // Reject egressPermitted=true fail-closed (ADR-2608130100)
    const badEgress = runtime.executeAction(firstAction, "VALIDATE_ONLY", {
      [binding.primaryKey]: "id-1",
      egressPermitted: true,
    });
    assert.equal(badEgress.ok, false);

    // Reject secret leak (ADR-0093)
    const badSecretKey = runtime.executeAction(firstAction, "VALIDATE_ONLY", {
      [binding.primaryKey]: "id-secret-key",
      egressPermitted: false,
      token: "synthetic-redacted-key",
    });
    assert.equal(badSecretKey.ok, false);

    const badSecretVal = runtime.executeAction(firstAction, "VALIDATE_ONLY", {
      [binding.primaryKey]: "id-secret-val",
      egressPermitted: false,
      note: ["ghp", "syntheticTest00000000000000000"].join("_"),
    });
    assert.equal(badSecretVal.ok, false);

    // Pass VALIDATE_ONLY then VALIDATE_AND_EXECUTE
    const payload: Record<string, unknown> = {
      [binding.primaryKey]: "id-valid-001",
      egressPermitted: false,
      executionMode: "VALIDATE_ONLY",
      governanceStatus: "admitted",
      createdAt: "2026-12-15T00:00:00.000Z",
    };
    const digest = computeValidationDigest(payload);
    payload.validationDigest = digest;

    const dry = runtime.executeAction(firstAction, "VALIDATE_ONLY", payload);
    assert.equal(dry.ok, true);
    assert.equal(runtime.listObjects(binding.objectType).length, 0);

    const exec = runtime.executeAction(firstAction, "VALIDATE_AND_EXECUTE", {
      ...payload,
      executionMode: "VALIDATE_AND_EXECUTE",
    });
    assert.equal(exec.ok, true);
    assert.equal(runtime.listObjects(binding.objectType).length, 1);

    // Reject duplicate execution idempotency violation
    const dup = runtime.executeAction(firstAction, "VALIDATE_AND_EXECUTE", payload);
    assert.equal(dup.ok, false);
  });

  it("registers AWAI-5008 AI DJ ontology objects and rejects rawAudioBytesSent > 0", () => {
    const summary = getSchemaSummary();
    for (const objName of [
      "ListeningSession",
      "AudioFeatureSnapshot",
      "GenerationProposal",
      "DeckTransitionPlan",
    ]) {
      assert.ok(summary.objectTypes.includes(objName), `Missing ObjectType ${objName}`);
    }
    for (const actionName of [
      "start-listening-session",
      "record-audio-feature-snapshot",
      "propose-generation",
      "plan-deck-transition",
    ]) {
      assert.ok(actionName in ACTION_BINDINGS, `Missing action binding ${actionName}`);
    }

    const runtime = createDomainOsdkRuntime();
    const rejectedRaw = runtime.executeAction("record-audio-feature-snapshot", "VALIDATE_ONLY", {
      entityId: "snap-raw-bad",
      listeningSessionId: "listen-1",
      rawAudioBytesSent: 512,
      egressPermitted: false,
    });
    assert.equal(rejectedRaw.ok, false);
    assert.match(rejectedRaw.reason ?? "", /rawAudioBytesSent/);

    const proposalBase: Record<string, unknown> = {
      entityId: "prop-001",
      featureSnapshotId: "snap-001",
      energy: 0.5,
      stylePrompt: "warm instrumental pad, seamless DJ transition loop",
      durationSec: 8,
      seed: 1234,
      model: "musicgen-small",
      epistemicStatus: "hypothesis",
      egressMode: "egress-off",
      rawAudioBytesSent: 0,
      egressPermitted: false,
      executionMode: "VALIDATE_ONLY",
      governanceStatus: "admitted",
      createdAt: "2026-12-31T00:00:00.000Z",
    };
    proposalBase.validationDigest = computeValidationDigest(proposalBase);

    const dry = runtime.executeAction("propose-generation", "VALIDATE_ONLY", proposalBase);
    assert.equal(dry.ok, true);
    const exec = runtime.executeAction("propose-generation", "VALIDATE_AND_EXECUTE", {
      ...proposalBase,
      executionMode: "VALIDATE_AND_EXECUTE",
    });
    assert.equal(exec.ok, true);
    assert.equal(runtime.listObjects("GenerationProposal").length, 1);
  });

  it("registers AWAI-5114 original structural style presets and enforces JUN-1837 rights guards", () => {
    const summary = getSchemaSummary();
    assert.ok(summary.objectTypes.includes("StructuralStylePreset"));
    assert.ok("register-style-preset" in ACTION_BINDINGS);
    assert.equal(STYLE_PRESETS.length, 6);

    const runtime = createDomainOsdkRuntime();
    for (const preset of STYLE_PRESETS) {
      assert.deepEqual(validateStylePresetRights(preset), { ok: true });
      assert.equal(preset.rightsStatus, RIGHTS_STATUS_ORIGINAL);
      assert.equal(preset.usesCopyrightedSamplesOrMelodies, false);
      assert.equal(preset.officialEndorsement, false);
      assert.equal(hasForbiddenCopyrightTerm(preset.generationPromptTemplate), false);

      const base: Record<string, unknown> = {
        entityId: `preset-${preset.presetId}`,
        presetId: preset.presetId,
        labelJa: preset.labelJa,
        labelEn: preset.labelEn,
        family: preset.family,
        timeSignature: preset.timeSignature,
        bpmMin: preset.bpmRange[0],
        bpmMax: preset.bpmRange[1],
        defaultBpm: preset.defaultBpm,
        swingPercent: preset.swingPercent,
        preferredCamelotKeys: preset.preferredCamelotKeys.join(","),
        rightsStatus: preset.rightsStatus,
        usesCopyrightedSamplesOrMelodies: false,
        officialEndorsement: false,
        generationPromptTemplate: preset.generationPromptTemplate,
        egressPermitted: false,
        executionMode: "VALIDATE_ONLY",
        governanceStatus: "admitted",
        createdAt: "2027-01-01T00:00:00.000Z",
      };
      base.validationDigest = computeValidationDigest(base);

      const dry = runtime.executeAction("register-style-preset", "VALIDATE_ONLY", base);
      assert.equal(dry.ok, true, `Dry-run failed for ${preset.presetId}: ${dry.reason}`);
      const exec = runtime.executeAction("register-style-preset", "VALIDATE_AND_EXECUTE", {
        ...base,
        executionMode: "VALIDATE_AND_EXECUTE",
      });
      assert.equal(exec.ok, true, `Execute failed for ${preset.presetId}: ${exec.reason}`);
    }
    assert.equal(runtime.listObjects("StructuralStylePreset").length, 6);

    // Fail-closed rights checks
    assert.equal(
      runtime.executeAction("register-style-preset", "VALIDATE_ONLY", {
        entityId: "bad-sample",
        egressPermitted: false,
        usesCopyrightedSamplesOrMelodies: true,
      }).ok,
      false,
    );
    assert.equal(
      runtime.executeAction("register-style-preset", "VALIDATE_ONLY", {
        entityId: "bad-endorse",
        egressPermitted: false,
        officialEndorsement: true,
      }).ok,
      false,
    );
    assert.equal(
      runtime.executeAction("propose-generation", "VALIDATE_ONLY", {
        entityId: "bad-term",
        egressPermitted: false,
        rawAudioBytesSent: 0,
        stylePrompt: "choro birds inspired song",
      }).ok,
      false,
    );
  });

  it("registers AWAI-5129 arrangement, scene, stem mix, and step override objects under JUN-1837", () => {
    const summary = getSchemaSummary();
    for (const objName of [
      "SongArrangement",
      "ArrangementScene",
      "StemMixState",
      "StepPatternOverride",
    ]) {
      assert.ok(summary.objectTypes.includes(objName), `Missing ObjectType ${objName}`);
    }
    for (const actionName of [
      "create-song-arrangement",
      "save-arrangement-scene",
      "update-stem-mix-state",
      "save-step-pattern-override",
    ]) {
      assert.ok(actionName in ACTION_BINDINGS, `Missing action binding ${actionName}`);
    }

    const runtime = createDomainOsdkRuntime();
    const createdAt = "2027-01-01T00:00:00.000Z";
    const arrBase: Record<string, unknown> = {
      entityId: "arr-quick-24",
      workspaceSessionId: "ws-kami-dj-local",
      arrangementName: "Quick 24-bar Set",
      templateId: "quick-24",
      bpm: 124,
      musicalKey: "F major",
      swingPercent: 55,
      totalBars: 24,
      sceneCount: 7,
      seed: 5129,
      rightsStatus: RIGHTS_STATUS_ORIGINAL,
      usesCopyrightedSamplesOrMelodies: false,
      officialEndorsement: false,
      rawAudioBytesSent: 0,
      egressPermitted: false,
      executionMode: "VALIDATE_ONLY",
      governanceStatus: "admitted",
      createdAt,
    };
    arrBase.validationDigest = computeValidationDigest(arrBase);
    assert.equal(runtime.executeAction("create-song-arrangement", "VALIDATE_ONLY", arrBase).ok, true);
    assert.equal(
      runtime.executeAction("create-song-arrangement", "VALIDATE_AND_EXECUTE", {
        ...arrBase,
        executionMode: "VALIDATE_AND_EXECUTE",
      }).ok,
      true,
    );

    const sceneBase: Record<string, unknown> = {
      entityId: "scene-1",
      arrangementId: "arr-quick-24",
      sceneOrder: 0,
      section: "intro",
      bars: 2,
      presetId: "acoustic-choro-groove",
      energy: 0.65,
      rightsStatus: RIGHTS_STATUS_ORIGINAL,
      usesCopyrightedSamplesOrMelodies: false,
      officialEndorsement: false,
      rawAudioBytesSent: 0,
      egressPermitted: false,
      executionMode: "VALIDATE_ONLY",
      governanceStatus: "admitted",
      createdAt,
    };
    sceneBase.validationDigest = computeValidationDigest(sceneBase);
    assert.equal(runtime.executeAction("save-arrangement-scene", "VALIDATE_AND_EXECUTE", sceneBase).ok, true);

    const stemBase: Record<string, unknown> = {
      entityId: "stem-bass-1",
      arrangementId: "arr-quick-24",
      stemId: "bass",
      gain: 0.85,
      muted: true,
      solo: false,
      rawAudioBytesSent: 0,
      egressPermitted: false,
      executionMode: "VALIDATE_ONLY",
      governanceStatus: "admitted",
      createdAt,
    };
    stemBase.validationDigest = computeValidationDigest(stemBase);
    assert.equal(runtime.executeAction("update-stem-mix-state", "VALIDATE_AND_EXECUTE", stemBase).ok, true);

    const stepBase: Record<string, unknown> = {
      entityId: "step-override-1",
      arrangementId: "arr-quick-24",
      stepsPerBar: 16,
      patternJson: JSON.stringify({ kick: [1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0] }),
      activeStepCount: 4,
      rawAudioBytesSent: 0,
      egressPermitted: false,
      executionMode: "VALIDATE_ONLY",
      governanceStatus: "admitted",
      createdAt,
    };
    stepBase.validationDigest = computeValidationDigest(stepBase);
    assert.equal(runtime.executeAction("save-step-pattern-override", "VALIDATE_AND_EXECUTE", stepBase).ok, true);

    // Reject rights violation and non-zero raw audio fail-closed
    assert.equal(
      runtime.executeAction("create-song-arrangement", "VALIDATE_ONLY", {
        ...arrBase,
        entityId: "arr-bad-rights",
        usesCopyrightedSamplesOrMelodies: true,
      }).ok,
      false,
    );
    assert.equal(
      runtime.executeAction("update-stem-mix-state", "VALIDATE_ONLY", {
        ...stemBase,
        entityId: "stem-bad-raw",
        rawAudioBytesSent: 64,
      }).ok,
      false,
    );

    assert.equal(runtime.listObjects("SongArrangement").length, 1);
    assert.equal(runtime.listObjects("ArrangementScene").length, 1);
    assert.equal(runtime.listObjects("StemMixState").length, 1);
    assert.equal(runtime.listObjects("StepPatternOverride").length, 1);
  });
});
