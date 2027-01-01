import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { STYLE_PRESETS } from "../osdk/style-presets.mts";
import {
  DEFAULT_AUDIO_GEN_BIN,
  MAX_DURATION_SEC,
  MAX_PROMPT_LENGTH,
  MIN_DURATION_SEC,
  RESERVED_YATAVERSE_PORT,
  buildAudioGenInvocation,
  buildRemoteAudioGenPlan,
  clampDurationSec,
  createBridgeServer,
  isLoopbackHost,
  isLoopbackUrl,
  parseWavMetadata,
  posixShellQuote,
  sanitizePrompt,
  validateGenerationRequest,
  validateSshHost,
} from "./listen-generate-bridge.mts";

const VALID_REQUEST = {
  proposalId: "prop-test-001",
  stylePrompt: "warm atmospheric synth pad, 120 BPM, A minor, seamless instrumental transition loop",
  bpm: 120,
  key: "A minor",
  energy: 0.62,
  durationSec: 12,
  seed: 4242,
  model: "musicgen-small",
  egressMode: "loopback-bridge",
  consentGranted: true,
  rawAudioBytesSent: 0,
  epistemicStatus: "hypothesis",
} as const;

describe("AWAI-5008 listen-generate-bridge", () => {
  it("rejects egress-off and missing consent fail-closed", () => {
    const noConsent = validateGenerationRequest({ ...VALID_REQUEST, consentGranted: false });
    assert.equal(noConsent.ok, false);
    if (!noConsent.ok) {
      assert.equal(noConsent.status, 403);
      assert.equal(noConsent.code, "egress_off");
    }

    const egressOff = validateGenerationRequest({ ...VALID_REQUEST, egressMode: "egress-off" });
    assert.equal(egressOff.ok, false);
    if (!egressOff.ok) assert.equal(egressOff.code, "egress_off");
  });

  it("rejects rawAudioBytesSent !== 0 and credential fields fail-closed", () => {
    const rawAudio = validateGenerationRequest({ ...VALID_REQUEST, rawAudioBytesSent: 128 });
    assert.equal(rawAudio.ok, false);
    if (!rawAudio.ok) assert.equal(rawAudio.code, "raw_audio_forbidden");

    const missingRawZero = validateGenerationRequest({ ...VALID_REQUEST, rawAudioBytesSent: undefined });
    assert.equal(missingRawZero.ok, false);

    const credKey = validateGenerationRequest({ ...VALID_REQUEST, token: "synthetic" });
    assert.equal(credKey.ok, false);
    if (!credKey.ok) assert.equal(credKey.code, "credential_field_forbidden");

    const secretPrompt = validateGenerationRequest({
      ...VALID_REQUEST,
      stylePrompt: `ambient pad ${["ghp", "syntheticTest00000000000000000"].join("_")}`,
    });
    assert.equal(secretPrompt.ok, false);
    if (!secretPrompt.ok) assert.equal(secretPrompt.code, "secret_in_prompt");
  });

  it("rejects artist impersonation cues and sanitizes control chars and length", () => {
    const cleaned = sanitizePrompt("  warm\u0000pad\n\tloop\u007f  " + "x".repeat(400));
    assert.equal(cleaned.length, MAX_PROMPT_LENGTH);
    assert.equal(/[\u0000-\u001f\u007f]/.test(cleaned), false);
    assert.ok(cleaned.startsWith("warm pad loop "));

    const impersonation = validateGenerationRequest({
      ...VALID_REQUEST,
      stylePrompt: "dreamy synth in the style of ExampleArtist",
    });
    assert.equal(impersonation.ok, false);
    if (!impersonation.ok) assert.equal(impersonation.code, "impersonation_cue_rejected");

    for (const forbidden of ["choro acoustic", "free tempo groove", "freetempo", "birds song", "aniplex", "sony"]) {
      const rejected = validateGenerationRequest({ ...VALID_REQUEST, stylePrompt: forbidden });
      assert.equal(rejected.ok, false, `Expected forbidden term rejected: ${forbidden}`);
      if (!rejected.ok) assert.equal(rejected.code, "copyright_term_rejected");
    }

    for (const preset of STYLE_PRESETS) {
      const accepted = validateGenerationRequest({
        ...VALID_REQUEST,
        proposalId: `prop-${preset.presetId}`,
        stylePrompt: preset.generationPromptTemplate,
        bpm: preset.defaultBpm,
        key: preset.defaultKey,
      });
      assert.equal(accepted.ok, true, `Preset prompt rejected for ${preset.presetId}`);
    }
  });

  it("clamps duration strictly within 4..30 seconds", () => {
    assert.equal(clampDurationSec(1), MIN_DURATION_SEC);
    assert.equal(clampDurationSec(999), MAX_DURATION_SEC);
    assert.equal(clampDurationSec(12.6), 13);
    assert.equal(clampDurationSec("not-a-number"), 8);

    const clampedLow = validateGenerationRequest({ ...VALID_REQUEST, durationSec: 2 });
    assert.equal(clampedLow.ok, true);
    if (clampedLow.ok) assert.equal(clampedLow.request.durationSec, MIN_DURATION_SEC);

    const clampedHigh = validateGenerationRequest({ ...VALID_REQUEST, durationSec: 60 });
    assert.equal(clampedHigh.ok, true);
    if (clampedHigh.ok) assert.equal(clampedHigh.request.durationSec, MAX_DURATION_SEC);
  });

  it("validates loopback hosts/URLs and refuses port 8788", () => {
    assert.equal(isLoopbackHost("127.0.0.1"), true);
    assert.equal(isLoopbackHost("localhost"), true);
    assert.equal(isLoopbackHost("0.0.0.0"), false);
    assert.equal(isLoopbackHost("example.com"), false);

    assert.equal(isLoopbackUrl("http://127.0.0.1:18791/generate").ok, true);
    assert.equal(isLoopbackUrl("http://localhost:18791/generate").ok, true);
    assert.equal(isLoopbackUrl("https://127.0.0.1:18791/generate").ok, false);
    assert.equal(isLoopbackUrl("http://100.82.98.110:18791/generate").ok, false);
    assert.equal(isLoopbackUrl(`http://127.0.0.1:${RESERVED_YATAVERSE_PORT}/generate`).ok, false);
    assert.equal(isLoopbackUrl("http://user:pass@127.0.0.1:18791/generate").ok, false);

    assert.throws(() => createBridgeServer({ host: "0.0.0.0", port: 0 }));
    assert.throws(() => createBridgeServer({ host: "127.0.0.1", port: RESERVED_YATAVERSE_PORT }));
  });

  it("builds shell-free argv invocation keeping metacharacters inert", () => {
    const trickyPrompt = "warm groove $(id); rm -rf / | echo backtick";
    const validated = validateGenerationRequest({
      ...VALID_REQUEST,
      stylePrompt: trickyPrompt,
      bpm: null,
      key: null,
    });
    assert.equal(validated.ok, true);
    if (!validated.ok) return;

    const invocation = buildAudioGenInvocation(validated.request, { outDir: "/tmp/kami-dj-test" });
    assert.equal(invocation.command, DEFAULT_AUDIO_GEN_BIN);
    assert.equal(invocation.options.shell, false);
    const promptIndex = invocation.args.indexOf("--prompt");
    assert.ok(promptIndex >= 0);
    assert.equal(invocation.args[promptIndex + 1], trickyPrompt);
    assert.ok(invocation.args.includes("--model"));
    assert.ok(invocation.args.includes("musicgen-small"));
    assert.ok(invocation.args.includes("--modality"));
    assert.ok(invocation.args.includes("music"));
    assert.ok(invocation.args.includes("--seconds"));
    assert.ok(invocation.args.includes("--seed"));
    assert.ok(invocation.args.includes("--out"));
  });

  it("serves /health and enforces consent + rawAudioBytesSent===0 over loopback HTTP", async () => {
    const server = createBridgeServer({ host: "127.0.0.1", port: 0, allowExec: false });
    await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
    const addr = server.address();
    assert.ok(addr && typeof addr === "object");
    const baseUrl = `http://127.0.0.1:${addr.port}`;

    try {
      const healthRes = await fetch(`${baseUrl}/health`);
      assert.equal(healthRes.status, 200);
      const health = (await healthRes.json()) as { ok: boolean; egressDefault: string; rawAudioBytesAccepted: number };
      assert.equal(health.ok, true);
      assert.equal(health.egressDefault, "egress-off");
      assert.equal(health.rawAudioBytesAccepted, 0);

      const deniedRes = await fetch(`${baseUrl}/generate`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ ...VALID_REQUEST, consentGranted: false }),
      });
      assert.equal(deniedRes.status, 403);

      const rawAudioRes = await fetch(`${baseUrl}/generate`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ ...VALID_REQUEST, rawAudioBytesSent: 64 }),
      });
      assert.equal(rawAudioRes.status, 400);

      const okRes = await fetch(`${baseUrl}/generate`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(VALID_REQUEST),
      });
      assert.equal(okRes.status, 200);
      const receipt = (await okRes.json()) as {
        ok: boolean;
        mode: string;
        rawAudioBytesSent: number;
        egressMode: string;
        model: string;
      };
      assert.equal(receipt.ok, true);
      assert.equal(receipt.mode, "dry-run");
      assert.equal(receipt.rawAudioBytesSent, 0);
      assert.equal(receipt.egressMode, "loopback-bridge");
      assert.equal(receipt.model, "musicgen-small");
    } finally {
      await new Promise<void>((resolve, reject) => server.close((err) => (err ? reject(err) : resolve())));
    }
  });

  it("allowlists only gad for --ssh-host, quotes remote args safely, and preserves loopback CORS", async () => {
    assert.equal(validateSshHost("gad"), "gad");
    for (const bad of ["evil.example", "-oProxyCommand=id", "root@gad", "gad;id", "", null, undefined]) {
      assert.throws(() => validateSshHost(bad));
    }

    assert.equal(posixShellQuote("a'b $(id) ; rm -rf /"), "'a'\\''b $(id) ; rm -rf /'");
    assert.throws(() => posixShellQuote("bad\0arg"));

    const trickyPrompt = "warm pad 'jazz' $(id); rm -rf /";
    const validated = validateGenerationRequest({ ...VALID_REQUEST, stylePrompt: trickyPrompt });
    assert.equal(validated.ok, true);
    if (!validated.ok) return;

    const plan = buildRemoteAudioGenPlan(validated.request, {
      sshHost: "gad",
      outDir: "/tmp/kami-dj-test",
      nonce: "deadbeef",
    });
    assert.equal(plan.generate.command, "ssh");
    assert.equal(plan.generate.options.shell, false);
    assert.equal(plan.fetch.command, "scp");
    assert.equal(plan.fetch.options.shell, false);
    assert.equal(plan.cleanup.command, "ssh");
    assert.equal(plan.cleanup.options.shell, false);
    assert.ok(plan.generate.args.includes("BatchMode=yes"));
    assert.ok(plan.generate.args.includes("gad"));
    assert.match(plan.remoteOutPath, /^\/tmp\/kami-dj-[A-Za-z0-9._-]+\.wav$/);
    const remoteCmd = plan.generate.args[plan.generate.args.length - 1];
    assert.ok(remoteCmd.includes(posixShellQuote(trickyPrompt)));
    assert.ok(plan.cleanup.args[plan.cleanup.args.length - 1].startsWith("rm -f "));

    assert.throws(() => createBridgeServer({ host: "127.0.0.1", port: 0, sshHost: "evil" as "gad" }));

    const wav = Buffer.alloc(44);
    wav.write("RIFF", 0, "ascii");
    wav.writeUInt32LE(36, 4);
    wav.write("WAVE", 8, "ascii");
    wav.write("fmt ", 12, "ascii");
    wav.writeUInt32LE(16, 16);
    wav.writeUInt16LE(1, 20);
    wav.writeUInt16LE(1, 22);
    wav.writeUInt32LE(32000, 24);
    wav.writeUInt16LE(16, 34);
    assert.deepEqual(parseWavMetadata(wav), {
      isValidWav: true,
      sampleRateHz: 32000,
      channels: 1,
      bitsPerSample: 16,
    });

    const server = createBridgeServer({ host: "127.0.0.1", port: 0, allowExec: false, sshHost: "gad" });
    await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
    const addr = server.address();
    assert.ok(addr && typeof addr === "object");
    const baseUrl = `http://127.0.0.1:${addr.port}`;
    try {
      const origin = "http://127.0.0.1:9630";
      const healthRes = await fetch(`${baseUrl}/health`, { headers: { Origin: origin } });
      assert.equal(healthRes.status, 200);
      assert.equal(healthRes.headers.get("access-control-allow-origin"), origin);
      const health = (await healthRes.json()) as { executionTarget: string; sshHost: string | null };
      assert.equal(health.executionTarget, "gad");
      assert.equal(health.sshHost, "gad");

      const deniedRes = await fetch(`${baseUrl}/generate`, {
        method: "POST",
        headers: { "content-type": "application/json", Origin: origin },
        body: JSON.stringify({ ...VALID_REQUEST, consentGranted: false }),
      });
      assert.equal(deniedRes.status, 403);
      assert.equal(deniedRes.headers.get("access-control-allow-origin"), origin);

      const okRes = await fetch(`${baseUrl}/generate`, {
        method: "POST",
        headers: { "content-type": "application/json", Origin: origin },
        body: JSON.stringify(VALID_REQUEST),
      });
      assert.equal(okRes.status, 200);
      assert.equal(okRes.headers.get("access-control-allow-origin"), origin);
      const receipt = (await okRes.json()) as { target: string; rawAudioBytesSent: number };
      assert.equal(receipt.target, "gad");
      assert.equal(receipt.rawAudioBytesSent, 0);
    } finally {
      await new Promise<void>((resolve, reject) => server.close((err) => (err ? reject(err) : resolve())));
    }
  });
});
