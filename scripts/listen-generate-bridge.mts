import { execFile } from "node:child_process";
import { createHash, randomUUID } from "node:crypto";
import { readFileSync, unlinkSync } from "node:fs";
import { createServer, type IncomingMessage, type Server, type ServerResponse } from "node:http";
import { tmpdir } from "node:os";
import { isAbsolute, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { hasForbiddenCopyrightTerm } from "../osdk/style-presets.mts";

export const ALLOWED_MODELS = ["musicgen-small"] as const;
export type AllowedModel = (typeof ALLOWED_MODELS)[number];

export const ALLOWED_SSH_HOSTS = ["gad"] as const;
export type AllowedSshHost = (typeof ALLOWED_SSH_HOSTS)[number];

export const MIN_DURATION_SEC = 4;
export const MAX_DURATION_SEC = 30;
export const DEFAULT_DURATION_SEC = 8;
export const MAX_PROMPT_LENGTH = 280;
export const MAX_BODY_BYTES = 16 * 1024;
export const RESERVED_YATAVERSE_PORT = 8788;
export const DEFAULT_BIND_HOST = "127.0.0.1";
export const DEFAULT_BRIDGE_PORT = 18791;
export const DEFAULT_AUDIO_GEN_BIN = "/home/gad/bin/audio-gen";
export const DEFAULT_EXEC_TIMEOUT_MS = 120_000;
export const REMOTE_AUDIO_GEN_TIMEOUT_MS = 300_000;

const SAFE_BIN_PATH_PATTERN = /^\/[A-Za-z0-9._/-]+$/;
const SAFE_REMOTE_WAV_PATTERN = /^\/tmp\/kami-dj-[A-Za-z0-9._-]+\.wav$/;

const SECRET_PATTERNS: readonly RegExp[] = [
  /\bsk-[A-Za-z0-9_-]{16,}\b/,
  /\b(?:ghp|gho|ghu|ghs|ghr)_[A-Za-z0-9_]{20,}\b/,
  /\bgithub_pat_[A-Za-z0-9_]{20,}\b/,
  /\blin_api_[A-Za-z0-9_]{16,}\b/,
  /\bAKIA[0-9A-Z]{16}\b/,
  /-----BEGIN (?:RSA |EC |ED25519 |OPENSSH )?PRIVATE KEY-----/,
];

const IMPERSONATION_PATTERNS: readonly RegExp[] = [
  /\bin\s+the\s+style\s+of\b/i,
  /\bsounds?\s+like\b/i,
  /\bimpersonat(?:e|ed|ing|ion)\b/i,
  /\bvoice\s+of\b/i,
  /\bstyle\s+of\s+[A-Za-z0-9]/i,
];

const SAFE_ID_PATTERN = /^[A-Za-z0-9._:-]{1,96}$/;
const KEY_PATTERN = /^[A-G](?:#|b)?\s+(?:major|minor)$/i;

export interface GenerationRequestInput {
  readonly proposalId?: string;
  readonly stylePrompt?: unknown;
  readonly bpm?: unknown;
  readonly key?: unknown;
  readonly energy?: unknown;
  readonly durationSec?: unknown;
  readonly seed?: unknown;
  readonly model?: unknown;
  readonly egressMode?: unknown;
  readonly consentGranted?: unknown;
  readonly rawAudioBytesSent?: unknown;
  readonly epistemicStatus?: unknown;
}

export interface ValidatedGenerationRequest {
  readonly proposalId: string;
  readonly stylePrompt: string;
  readonly bpm: number | null;
  readonly key: string | null;
  readonly energy: number;
  readonly durationSec: number;
  readonly seed: number;
  readonly model: AllowedModel;
  readonly egressMode: "loopback-bridge";
  readonly consentGranted: true;
  readonly rawAudioBytesSent: 0;
  readonly epistemicStatus: "hypothesis";
}

export interface ValidationFailure {
  readonly ok: false;
  readonly status: number;
  readonly code: string;
  readonly reason: string;
}

export interface ValidationSuccess {
  readonly ok: true;
  readonly request: ValidatedGenerationRequest;
}

export type ValidationResult = ValidationSuccess | ValidationFailure;

export interface AudioGenInvocation {
  readonly command: string;
  readonly args: readonly string[];
  readonly outPath: string;
  readonly options: {
    readonly shell: false;
    readonly timeout: number;
    readonly windowsHide: true;
  };
}

export interface BridgeReceipt {
  readonly ok: true;
  readonly mode: "dry-run" | "executed";
  readonly target: "local" | AllowedSshHost;
  readonly proposalId: string;
  readonly model: AllowedModel;
  readonly durationSec: number;
  readonly seed: number;
  readonly bpm: number | null;
  readonly key: string | null;
  readonly stylePrompt: string;
  readonly egressMode: "loopback-bridge";
  readonly rawAudioBytesSent: 0;
  readonly epistemicStatus: "hypothesis";
  readonly command: string;
  readonly args: readonly string[];
  readonly outPath: string;
  readonly elapsedMs?: number;
  readonly wavBytes?: number;
  readonly wavSha256?: string;
  readonly wavSampleRateHz?: number | null;
  readonly wavChannels?: number | null;
  readonly wavBitsPerSample?: number | null;
  readonly remoteOutPath?: string;
  readonly stderrTail?: string;
  readonly recordedAt: string;
}

export interface RemoteExecStep {
  readonly command: string;
  readonly args: readonly string[];
  readonly options: {
    readonly shell: false;
    readonly timeout: number;
    readonly windowsHide: true;
  };
}

export interface RemoteAudioGenPlan {
  readonly sshHost: AllowedSshHost;
  readonly remoteOutPath: string;
  readonly localOutPath: string;
  readonly generate: RemoteExecStep;
  readonly fetch: RemoteExecStep;
  readonly cleanup: RemoteExecStep;
}

export interface BridgeServerOptions {
  readonly host?: string;
  readonly port?: number;
  readonly allowExec?: boolean;
  readonly sshHost?: AllowedSshHost;
  readonly audioGenBin?: string;
  readonly outDir?: string;
  readonly timeoutMs?: number;
}

export function validateSshHost(raw: unknown): AllowedSshHost {
  if (typeof raw !== "string" || !(ALLOWED_SSH_HOSTS as readonly string[]).includes(raw)) {
    throw new Error(`Disallowed SSH host "${String(raw)}"; only allowlisted hosts permitted: ${ALLOWED_SSH_HOSTS.join(", ")}`);
  }
  return raw as AllowedSshHost;
}

export function posixShellQuote(arg: string): string {
  if (arg.includes("\0")) {
    throw new Error("Null byte rejected in remote argument");
  }
  return `'${arg.replace(/'/g, "'\\''")}'`;
}

export function parseWavMetadata(bytes: Buffer): {
  readonly isValidWav: boolean;
  readonly sampleRateHz: number | null;
  readonly channels: number | null;
  readonly bitsPerSample: number | null;
} {
  if (bytes.length < 44) {
    return { isValidWav: false, sampleRateHz: null, channels: null, bitsPerSample: null };
  }
  const riff = bytes.toString("ascii", 0, 4);
  const wave = bytes.toString("ascii", 8, 12);
  if (riff !== "RIFF" || wave !== "WAVE") {
    return { isValidWav: false, sampleRateHz: null, channels: null, bitsPerSample: null };
  }
  let offset = 12;
  while (offset + 8 <= bytes.length) {
    const chunkId = bytes.toString("ascii", offset, offset + 4);
    const chunkSize = bytes.readUInt32LE(offset + 4);
    if (chunkId === "fmt " && chunkSize >= 16 && offset + 8 + 16 <= bytes.length) {
      return {
        isValidWav: true,
        channels: bytes.readUInt16LE(offset + 10),
        sampleRateHz: bytes.readUInt32LE(offset + 12),
        bitsPerSample: bytes.readUInt16LE(offset + 22),
      };
    }
    const next = offset + 8 + chunkSize + (chunkSize % 2);
    if (next <= offset) break;
    offset = next;
  }
  return { isValidWav: true, sampleRateHz: null, channels: null, bitsPerSample: null };
}

export function isLoopbackHost(host: string): boolean {
  const normalized = host.trim().toLowerCase();
  return normalized === "127.0.0.1" || normalized === "localhost";
}

export function isLoopbackUrl(rawUrl: string): { readonly ok: true; readonly url: URL } | { readonly ok: false; readonly reason: string } {
  let parsed: URL;
  try {
    parsed = new URL(rawUrl);
  } catch {
    return { ok: false, reason: "Invalid bridge URL" };
  }
  if (parsed.protocol !== "http:") {
    return { ok: false, reason: "Loopback bridge URL must use http:// scheme only" };
  }
  if (parsed.username || parsed.password) {
    return { ok: false, reason: "Loopback bridge URL must not contain credentials" };
  }
  if (!isLoopbackHost(parsed.hostname)) {
    return { ok: false, reason: `Non-loopback bridge host rejected: ${parsed.hostname}` };
  }
  const port = parsed.port ? Number(parsed.port) : 80;
  if (!Number.isInteger(port) || port < 1 || port > 65535) {
    return { ok: false, reason: "Invalid bridge port" };
  }
  if (port === RESERVED_YATAVERSE_PORT) {
    return { ok: false, reason: `Port ${RESERVED_YATAVERSE_PORT} is reserved for Yataverse OSDK` };
  }
  return { ok: true, url: parsed };
}

export function clampDurationSec(raw: unknown): number {
  const num = typeof raw === "number" ? raw : Number(raw);
  if (!Number.isFinite(num)) return DEFAULT_DURATION_SEC;
  return Math.max(MIN_DURATION_SEC, Math.min(MAX_DURATION_SEC, Math.round(num)));
}

export function containsSecret(text: string): boolean {
  return SECRET_PATTERNS.some((pattern) => pattern.test(text));
}

export function containsImpersonationCue(text: string): boolean {
  return IMPERSONATION_PATTERNS.some((pattern) => pattern.test(text));
}

export function sanitizePrompt(raw: unknown): string {
  if (typeof raw !== "string") return "";
  // Strip ASCII control characters (C0 + DEL), collapse whitespace, clamp length.
  let cleaned = "";
  for (let i = 0; i < raw.length; i += 1) {
    const code = raw.charCodeAt(i);
    if (code < 0x20 || code === 0x7f) {
      cleaned += " ";
    } else {
      cleaned += raw[i];
    }
  }
  const collapsed = cleaned.replace(/\s+/g, " ").trim();
  if (collapsed.length <= MAX_PROMPT_LENGTH) return collapsed;
  return collapsed.slice(0, MAX_PROMPT_LENGTH).trim();
}

export function validateGenerationRequest(input: unknown): ValidationResult {
  if (input === null || typeof input !== "object" || Array.isArray(input)) {
    return { ok: false, status: 400, code: "invalid_payload", reason: "Request payload must be a JSON object" };
  }
  const body = input as GenerationRequestInput;

  // Reject any forbidden credential keys (ADR-0093).
  const forbiddenKeys = new Set([
    "privatekey",
    "private_key",
    "passphrase",
    "secret",
    "apikey",
    "api_key",
    "password",
    "token",
    "accesstoken",
    "access_token",
    "authorization",
    "cookie",
  ]);
  for (const key of Object.keys(body)) {
    if (forbiddenKeys.has(key.toLowerCase())) {
      return {
        ok: false,
        status: 400,
        code: "credential_field_forbidden",
        reason: `Credential Cards violation (ADR-0093): forbidden key "${key}"`,
      };
    }
  }

  // Green-Cross: default egress-off; require explicit opt-in and consent.
  if (body.egressMode !== "loopback-bridge" || body.consentGranted !== true) {
    return {
      ok: false,
      status: 403,
      code: "egress_off",
      reason: "Green-Cross egress-off: egressMode='loopback-bridge' and consentGranted=true are required",
    };
  }

  // Raw audio bytes must never be transmitted.
  if (body.rawAudioBytesSent !== 0) {
    return {
      ok: false,
      status: 400,
      code: "raw_audio_forbidden",
      reason: "Green-Cross violation: rawAudioBytesSent must be strictly 0",
    };
  }

  const modelRaw = body.model === undefined ? "musicgen-small" : body.model;
  if (typeof modelRaw !== "string" || !(ALLOWED_MODELS as readonly string[]).includes(modelRaw)) {
    return {
      ok: false,
      status: 400,
      code: "unsupported_model",
      reason: `Only allowlisted models are accepted: ${ALLOWED_MODELS.join(", ")}`,
    };
  }

  const rawPrompt = typeof body.stylePrompt === "string" ? body.stylePrompt : "";
  if (containsSecret(rawPrompt)) {
    return {
      ok: false,
      status: 400,
      code: "secret_in_prompt",
      reason: "Credential Cards violation (ADR-0093): secret pattern detected in prompt",
    };
  }

  const stylePrompt = sanitizePrompt(rawPrompt);
  if (!stylePrompt) {
    return { ok: false, status: 400, code: "empty_prompt", reason: "stylePrompt must be a non-empty string" };
  }
  if (containsImpersonationCue(stylePrompt)) {
    return {
      ok: false,
      status: 400,
      code: "impersonation_cue_rejected",
      reason: "Prompts must not contain artist impersonation cues",
    };
  }
  if (hasForbiddenCopyrightTerm(stylePrompt)) {
    return {
      ok: false,
      status: 400,
      code: "copyright_term_rejected",
      reason: "Prompts must not contain copyrighted song titles or artist names (JUN-1837)",
    };
  }

  let bpm: number | null = null;
  if (body.bpm !== undefined && body.bpm !== null) {
    if (typeof body.bpm !== "number" || !Number.isFinite(body.bpm) || body.bpm < 40 || body.bpm > 240) {
      return { ok: false, status: 400, code: "invalid_bpm", reason: "bpm must be null or within 40..240" };
    }
    bpm = Math.round(body.bpm * 10) / 10;
  }

  let musicalKey: string | null = null;
  if (body.key !== undefined && body.key !== null) {
    if (typeof body.key !== "string" || !KEY_PATTERN.test(body.key.trim())) {
      return { ok: false, status: 400, code: "invalid_key", reason: "key must be null or '<root> major|minor'" };
    }
    musicalKey = body.key.trim();
  }

  const energyRaw = body.energy === undefined ? 0.5 : body.energy;
  if (typeof energyRaw !== "number" || !Number.isFinite(energyRaw) || energyRaw < 0 || energyRaw > 1) {
    return { ok: false, status: 400, code: "invalid_energy", reason: "energy must be within 0..1" };
  }

  const durationSec = clampDurationSec(body.durationSec);

  const seedRaw = body.seed === undefined ? 1 : body.seed;
  if (typeof seedRaw !== "number" || !Number.isInteger(seedRaw) || seedRaw < 0 || seedRaw > 2_147_483_647) {
    return { ok: false, status: 400, code: "invalid_seed", reason: "seed must be an integer in 0..2147483647" };
  }

  const proposalIdRaw = typeof body.proposalId === "string" && body.proposalId.trim() ? body.proposalId.trim() : `prop-${randomUUID()}`;
  if (!SAFE_ID_PATTERN.test(proposalIdRaw)) {
    return { ok: false, status: 400, code: "invalid_proposal_id", reason: "proposalId contains disallowed characters" };
  }

  return {
    ok: true,
    request: {
      proposalId: proposalIdRaw,
      stylePrompt,
      bpm,
      key: musicalKey,
      energy: Math.round(energyRaw * 1000) / 1000,
      durationSec,
      seed: seedRaw,
      model: modelRaw as AllowedModel,
      egressMode: "loopback-bridge",
      consentGranted: true,
      rawAudioBytesSent: 0,
      epistemicStatus: "hypothesis",
    },
  };
}

export function buildAudioGenInvocation(
  req: ValidatedGenerationRequest,
  opts: { readonly audioGenBin?: string; readonly outDir?: string; readonly timeoutMs?: number } = {},
): AudioGenInvocation {
  const command = opts.audioGenBin ?? DEFAULT_AUDIO_GEN_BIN;
  if (!isAbsolute(command) || command.includes("\0")) {
    throw new Error("audioGenBin must be an absolute path without null bytes");
  }
  const outDir = opts.outDir ?? tmpdir();
  const safeId = req.proposalId.replace(/[^A-Za-z0-9._-]/g, "_");
  const outPath = join(outDir, `kami-dj-${safeId}-${req.seed}.wav`);
  const args: readonly string[] = [
    "--model",
    req.model,
    "--modality",
    "music",
    "--prompt",
    req.stylePrompt,
    "--seconds",
    String(req.durationSec),
    "--seed",
    String(req.seed),
    "--out",
    outPath,
  ];
  return {
    command,
    args,
    outPath,
    options: {
      shell: false,
      timeout: opts.timeoutMs ?? DEFAULT_EXEC_TIMEOUT_MS,
      windowsHide: true,
    },
  };
}

export function buildRemoteAudioGenPlan(
  req: ValidatedGenerationRequest,
  opts: {
    readonly sshHost: AllowedSshHost;
    readonly audioGenBin?: string;
    readonly outDir?: string;
    readonly timeoutMs?: number;
    readonly nonce?: string;
  },
): RemoteAudioGenPlan {
  const sshHost = validateSshHost(opts.sshHost);
  const audioGenBin = opts.audioGenBin ?? DEFAULT_AUDIO_GEN_BIN;
  if (!SAFE_BIN_PATH_PATTERN.test(audioGenBin)) {
    throw new Error(`Invalid audioGenBin path: ${audioGenBin}`);
  }
  const safeId = req.proposalId.replace(/[^A-Za-z0-9._-]/g, "_");
  const rawNonce = opts.nonce ?? randomUUID().slice(0, 8);
  const safeNonce = rawNonce.replace(/[^A-Za-z0-9._-]/g, "");
  const remoteOutPath = `/tmp/kami-dj-${safeId}-${req.seed}-${safeNonce}.wav`;
  if (!SAFE_REMOTE_WAV_PATTERN.test(remoteOutPath)) {
    throw new Error(`Unsafe remote output path generated: ${remoteOutPath}`);
  }
  const outDir = opts.outDir ?? tmpdir();
  const localOutPath = join(outDir, `kami-dj-${safeId}-${req.seed}-${safeNonce}.wav`);
  const timeoutMs = opts.timeoutMs ?? REMOTE_AUDIO_GEN_TIMEOUT_MS;
  const remoteArgv = [
    audioGenBin,
    "--model",
    req.model,
    "--modality",
    "music",
    "--prompt",
    req.stylePrompt,
    "--seconds",
    String(req.durationSec),
    "--seed",
    String(req.seed),
    "--out",
    remoteOutPath,
  ];
  const remoteCmd = remoteArgv.map(posixShellQuote).join(" ");
  const cleanupCmd = `rm -f ${posixShellQuote(remoteOutPath)}`;
  const sshBase = ["-o", "BatchMode=yes", "-o", "ConnectTimeout=10"];
  return {
    sshHost,
    remoteOutPath,
    localOutPath,
    generate: {
      command: "ssh",
      args: [...sshBase, sshHost, "--", remoteCmd],
      options: { shell: false, timeout: timeoutMs, windowsHide: true },
    },
    fetch: {
      command: "scp",
      args: ["-q", ...sshBase, `${sshHost}:${remoteOutPath}`, localOutPath],
      options: { shell: false, timeout: 60_000, windowsHide: true },
    },
    cleanup: {
      command: "ssh",
      args: [...sshBase, sshHost, "--", cleanupCmd],
      options: { shell: false, timeout: 15_000, windowsHide: true },
    },
  };
}

function buildReceipt(
  req: ValidatedGenerationRequest,
  invocation: AudioGenInvocation,
  mode: "dry-run" | "executed",
  extra: Partial<BridgeReceipt> = {},
): BridgeReceipt {
  return {
    ok: true,
    mode,
    target: extra.target ?? "local",
    proposalId: req.proposalId,
    model: req.model,
    durationSec: req.durationSec,
    seed: req.seed,
    bpm: req.bpm,
    key: req.key,
    stylePrompt: req.stylePrompt,
    egressMode: "loopback-bridge",
    rawAudioBytesSent: 0,
    epistemicStatus: "hypothesis",
    command: invocation.command,
    args: invocation.args,
    outPath: invocation.outPath,
    ...extra,
    recordedAt: new Date().toISOString(),
  };
}

function execStep(step: RemoteExecStep): Promise<{ stdout: string; stderr: string }> {
  return new Promise((resolvePromise, rejectPromise) => {
    execFile(step.command, [...step.args], step.options, (err, stdout, stderr) => {
      if (err) {
        const detail = stderr ? `${err.message}: ${stderr.trim().slice(-400)}` : err.message;
        rejectPromise(new Error(detail));
        return;
      }
      resolvePromise({ stdout: String(stdout ?? ""), stderr: String(stderr ?? "") });
    });
  });
}

async function runAudioGen(invocation: AudioGenInvocation): Promise<{ elapsedMs: number; stderrTail: string }> {
  const started = Date.now();
  const { stderr } = await execStep({
    command: invocation.command,
    args: invocation.args,
    options: invocation.options,
  });
  return { elapsedMs: Date.now() - started, stderrTail: stderr.trim().slice(-600) };
}

async function runRemoteAudioGen(plan: RemoteAudioGenPlan): Promise<{ elapsedMs: number; stderrTail: string }> {
  const started = Date.now();
  try {
    const genRes = await execStep(plan.generate);
    await execStep(plan.fetch);
    const bytes = readFileSync(plan.localOutPath);
    const meta = parseWavMetadata(bytes);
    if (!meta.isValidWav) {
      throw new Error("Fetched remote output is not a valid RIFF/WAVE file");
    }
    return {
      elapsedMs: Date.now() - started,
      stderrTail: `${genRes.stdout}\n${genRes.stderr}`.trim().slice(-600),
    };
  } finally {
    await execStep(plan.cleanup).catch(() => undefined);
  }
}

function sendJson(res: ServerResponse, status: number, payload: unknown): void {
  const body = JSON.stringify(payload);
  res.writeHead(status, {
    "content-type": "application/json; charset=utf-8",
    "content-length": Buffer.byteLength(body, "utf8"),
    "cache-control": "no-store",
  });
  res.end(body);
}

function isAllowedCorsOrigin(origin: string | undefined): string | null {
  if (!origin) return null;
  try {
    const parsed = new URL(origin);
    if ((parsed.protocol === "http:" || parsed.protocol === "https:") && isLoopbackHost(parsed.hostname)) {
      return origin;
    }
  } catch {
    return null;
  }
  return null;
}

function applyLoopbackCors(req: IncomingMessage, res: ServerResponse): void {
  const origin = req.headers.origin;
  const allowed = isAllowedCorsOrigin(typeof origin === "string" ? origin : undefined);
  if (allowed) {
    res.setHeader("access-control-allow-origin", allowed);
    res.setHeader("vary", "Origin");
  }
  res.setHeader("access-control-allow-methods", "GET, POST, OPTIONS");
  res.setHeader("access-control-allow-headers", "content-type");
  res.setHeader(
    "access-control-expose-headers",
    "x-kami-mode, x-kami-target, x-kami-model, x-kami-duration-ms, x-kami-raw-audio-bytes-sent",
  );
}

function readBoundedBody(req: IncomingMessage): Promise<string> {
  return new Promise((resolvePromise, rejectPromise) => {
    const chunks: Buffer[] = [];
    let total = 0;
    req.on("data", (chunk: Buffer) => {
      total += chunk.length;
      if (total > MAX_BODY_BYTES) {
        rejectPromise(new Error("payload_too_large"));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on("end", () => resolvePromise(Buffer.concat(chunks).toString("utf8")));
    req.on("error", rejectPromise);
  });
}

export function createBridgeServer(options: BridgeServerOptions = {}): Server {
  const host = options.host ?? DEFAULT_BIND_HOST;
  const port = options.port ?? DEFAULT_BRIDGE_PORT;
  const allowExec = options.allowExec === true;
  const sshHost = options.sshHost !== undefined ? validateSshHost(options.sshHost) : undefined;
  if (!isLoopbackHost(host)) {
    throw new Error(`Refusing non-loopback bind host "${host}"; only 127.0.0.1/localhost permitted`);
  }
  if (port === RESERVED_YATAVERSE_PORT) {
    throw new Error(`Refusing reserved Yataverse OSDK port ${RESERVED_YATAVERSE_PORT}`);
  }

  return createServer(async (req, res) => {
    applyLoopbackCors(req, res);

    if (req.method === "OPTIONS") {
      res.writeHead(204);
      res.end();
      return;
    }

    const reqUrl = new URL(req.url ?? "/", `http://${host}:${port}`);

    if (req.method === "GET" && reqUrl.pathname === "/health") {
      sendJson(res, 200, {
        ok: true,
        service: "kami-daw-listen-generate-bridge",
        host,
        allowExec,
        executionTarget: sshHost ?? "local",
        sshHost: sshHost ?? null,
        egressDefault: "egress-off",
        rawAudioBytesAccepted: 0,
        models: ALLOWED_MODELS,
      });
      return;
    }

    if (req.method === "POST" && reqUrl.pathname === "/generate") {
      let rawText: string;
      try {
        rawText = await readBoundedBody(req);
      } catch (err) {
        const msg = err instanceof Error ? err.message : "read_error";
        if (msg === "payload_too_large") {
          sendJson(res, 413, { ok: false, code: "payload_too_large", reason: "Payload exceeds 16 KiB metadata limit" });
          return;
        }
        sendJson(res, 400, { ok: false, code: "read_error", reason: "Failed to read request body" });
        return;
      }

      let parsed: unknown;
      try {
        parsed = JSON.parse(rawText);
      } catch {
        sendJson(res, 400, { ok: false, code: "invalid_json", reason: "Request body must be valid JSON" });
        return;
      }

      const validated = validateGenerationRequest(parsed);
      if (!validated.ok) {
        sendJson(res, validated.status, validated);
        return;
      }

      if (sshHost) {
        const plan = buildRemoteAudioGenPlan(validated.request, {
          sshHost,
          audioGenBin: options.audioGenBin,
          outDir: options.outDir,
          timeoutMs: options.timeoutMs,
        });
        if (!allowExec) {
          sendJson(
            res,
            200,
            buildReceipt(
              validated.request,
              { command: plan.generate.command, args: plan.generate.args, outPath: plan.localOutPath, options: plan.generate.options },
              "dry-run",
              { target: sshHost, remoteOutPath: plan.remoteOutPath },
            ),
          );
          return;
        }
        try {
          const { elapsedMs } = await runRemoteAudioGen(plan);
          const wavBytes = readFileSync(plan.localOutPath);
          res.writeHead(200, {
            "content-type": "audio/wav",
            "content-length": wavBytes.length,
            "cache-control": "no-store",
            "x-kami-mode": "executed",
            "x-kami-target": sshHost,
            "x-kami-model": validated.request.model,
            "x-kami-duration-ms": String(elapsedMs),
            "x-kami-raw-audio-bytes-sent": "0",
          });
          res.end(wavBytes);
        } catch (err) {
          const message = err instanceof Error ? err.message : "remote audio-gen execution failed";
          sendJson(res, 502, {
            ok: false,
            code: "audio_gen_failed",
            target: sshHost,
            reason: message,
            mode: "executed",
          });
        } finally {
          try {
            unlinkSync(plan.localOutPath);
          } catch {
            // ignore if file was never created
          }
        }
        return;
      }

      const invocation = buildAudioGenInvocation(validated.request, {
        audioGenBin: options.audioGenBin,
        outDir: options.outDir,
        timeoutMs: options.timeoutMs,
      });

      if (!allowExec) {
        sendJson(res, 200, buildReceipt(validated.request, invocation, "dry-run", { target: "local" }));
        return;
      }

      try {
        const { elapsedMs } = await runAudioGen(invocation);
        const wavBytes = readFileSync(invocation.outPath);
        res.writeHead(200, {
          "content-type": "audio/wav",
          "content-length": wavBytes.length,
          "cache-control": "no-store",
          "x-kami-mode": "executed",
          "x-kami-target": "local",
          "x-kami-model": validated.request.model,
          "x-kami-duration-ms": String(elapsedMs),
          "x-kami-raw-audio-bytes-sent": "0",
        });
        res.end(wavBytes);
      } catch (err) {
        const message = err instanceof Error ? err.message : "audio-gen execution failed";
        sendJson(res, 502, {
          ok: false,
          code: "audio_gen_failed",
          target: "local",
          reason: message,
          mode: "executed",
        });
      }
      return;
    }

    sendJson(res, 404, { ok: false, code: "not_found", reason: "Route not found" });
  });
}

function readArgValue(argv: readonly string[], flag: string): string | undefined {
  const index = argv.indexOf(flag);
  if (index === -1 || index + 1 >= argv.length) return undefined;
  return argv[index + 1];
}

async function runCli(argv: readonly string[]): Promise<void> {
  const sshHostRaw = readArgValue(argv, "--ssh-host");
  const sshHost = sshHostRaw !== undefined ? validateSshHost(sshHostRaw) : undefined;
  const timeoutRaw = readArgValue(argv, "--timeout-ms");
  const timeoutMs = timeoutRaw ? Number(timeoutRaw) : undefined;
  if (timeoutMs !== undefined && (!Number.isInteger(timeoutMs) || timeoutMs < 1_000 || timeoutMs > 900_000)) {
    throw new Error(`Invalid --timeout-ms: ${String(timeoutRaw)}`);
  }

  if (argv.includes("--serve")) {
    const host = readArgValue(argv, "--host") ?? DEFAULT_BIND_HOST;
    const portRaw = readArgValue(argv, "--port");
    const port = portRaw ? Number(portRaw) : DEFAULT_BRIDGE_PORT;
    if (!Number.isInteger(port) || port < 0 || port > 65535) {
      throw new Error(`Invalid port: ${String(portRaw)}`);
    }
    const allowExec = argv.includes("--allow-exec");
    const audioGenBin = readArgValue(argv, "--audio-gen-bin") ?? DEFAULT_AUDIO_GEN_BIN;
    const outDir = readArgValue(argv, "--out-dir");
    const server = createBridgeServer({ host, port, allowExec, sshHost, audioGenBin, outDir, timeoutMs });
    server.listen(port, host, () => {
      const addr = server.address();
      const boundPort = typeof addr === "object" && addr ? addr.port : port;
      console.log(
        JSON.stringify({
          ok: true,
          event: "listening",
          url: `http://${host}:${boundPort}`,
          allowExec,
          executionTarget: sshHost ?? "local",
          sshHost: sshHost ?? null,
          rawAudioBytesAccepted: 0,
        }),
      );
    });
    return;
  }

  const jsonArg = readArgValue(argv, "--validate-json");
  const fileArg = readArgValue(argv, "--proposal-file");
  if (!jsonArg && !fileArg) {
    console.error(
      "Usage: node scripts/listen-generate-bridge.mts (--serve [--port 18791] [--allow-exec] [--ssh-host gad] | --validate-json '<json>' | --proposal-file <path>) [--execute] [--ssh-host gad] [--out-dir <dir>]",
    );
    process.exit(1);
  }

  const rawText = jsonArg ?? readFileSync(fileArg!, "utf8");
  const parsed = JSON.parse(rawText) as unknown;
  const validated = validateGenerationRequest(parsed);
  if (!validated.ok) {
    console.error(JSON.stringify(validated, null, 2));
    process.exit(1);
  }

  const audioGenBin = readArgValue(argv, "--audio-gen-bin") ?? DEFAULT_AUDIO_GEN_BIN;
  const outDir = readArgValue(argv, "--out-dir");

  if (sshHost) {
    const plan = buildRemoteAudioGenPlan(validated.request, { sshHost, audioGenBin, outDir, timeoutMs });
    const inv: AudioGenInvocation = {
      command: plan.generate.command,
      args: plan.generate.args,
      outPath: plan.localOutPath,
      options: plan.generate.options,
    };
    if (argv.includes("--execute")) {
      const { elapsedMs, stderrTail } = await runRemoteAudioGen(plan);
      const bytes = readFileSync(plan.localOutPath);
      const meta = parseWavMetadata(bytes);
      const sha256 = createHash("sha256").update(bytes).digest("hex");
      console.log(
        JSON.stringify(
          buildReceipt(validated.request, inv, "executed", {
            target: sshHost,
            remoteOutPath: plan.remoteOutPath,
            elapsedMs,
            wavBytes: bytes.length,
            wavSha256: sha256,
            wavSampleRateHz: meta.sampleRateHz,
            wavChannels: meta.channels,
            wavBitsPerSample: meta.bitsPerSample,
            stderrTail,
          }),
          null,
          2,
        ),
      );
      return;
    }
    console.log(
      JSON.stringify(buildReceipt(validated.request, inv, "dry-run", { target: sshHost, remoteOutPath: plan.remoteOutPath }), null, 2),
    );
    return;
  }

  const invocation = buildAudioGenInvocation(validated.request, { audioGenBin, outDir, timeoutMs });

  if (argv.includes("--execute")) {
    const { elapsedMs, stderrTail } = await runAudioGen(invocation);
    const bytes = readFileSync(invocation.outPath);
    const meta = parseWavMetadata(bytes);
    const sha256 = createHash("sha256").update(bytes).digest("hex");
    console.log(
      JSON.stringify(
        buildReceipt(validated.request, invocation, "executed", {
          target: "local",
          elapsedMs,
          wavBytes: bytes.length,
          wavSha256: sha256,
          wavSampleRateHz: meta.sampleRateHz,
          wavChannels: meta.channels,
          wavBitsPerSample: meta.bitsPerSample,
          stderrTail,
        }),
        null,
        2,
      ),
    );
    return;
  }

  console.log(JSON.stringify(buildReceipt(validated.request, invocation, "dry-run", { target: "local" }), null, 2));
}

const isMain = process.argv[1] !== undefined && fileURLToPath(import.meta.url) === resolve(process.argv[1]);
if (isMain) {
  runCli(process.argv.slice(2)).catch((err) => {
    console.error(JSON.stringify({ ok: false, code: "cli_error", reason: err instanceof Error ? err.message : String(err) }));
    process.exit(1);
  });
}
