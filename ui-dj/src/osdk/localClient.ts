/**
 * Honest local Foundry v2 adapter for @osdk/client & @osdk/react.
 *
 * - Runs completely in-process against https://offline.invalid (zero external
 *   Palantir server URL, zero silent egress, rawAudioBytesSent === 0).
 * - Serves real ontology metadata from ../osdk/ontology-metadata.json for:
 *   ListeningSession, AudioFeatureSnapshot, GenerationProposal, DeckTransitionPlan.
 * - Enforces VALIDATE_ONLY -> VALIDATE_AND_EXECUTE with SHA-256 validation
 *   digest matching osdk/runtime.mts, ADR-2608130100 Green-Cross fail-closed
 *   guards, and ADR-0093 forbidden credential key/secret scanning.
 */

import { createClient, type Client } from "@osdk/client";
import ontologyMetadataRaw from "@kami-daw/osdk-metadata";
import {
  hasForbiddenCopyrightTerm,
  RIGHTS_STATUS_ORIGINAL,
  STYLE_PRESETS,
} from "@kami-daw/osdk-presets";
import { $ontologyRid } from "@kami-daw/osdk-sdk";

const ORIGIN = "https://offline.invalid";
const ONTOLOGY_PATH = `/api/v2/ontologies/${$ontologyRid}`;

export const TRACKED_OBJECT_TYPES = [
  "StructuralStylePreset",
  "SongArrangement",
  "ArrangementScene",
  "StemMixState",
  "StepPatternOverride",
  "ListeningSession",
  "AudioFeatureSnapshot",
  "GenerationProposal",
  "DeckTransitionPlan",
] as const;

export type TrackedObjectType = (typeof TRACKED_OBJECT_TYPES)[number];

export const ACTION_BINDINGS = {
  "register-style-preset": { objectType: "StructuralStylePreset" as const, primaryKey: "entityId" },
  "create-song-arrangement": { objectType: "SongArrangement" as const, primaryKey: "entityId" },
  "save-arrangement-scene": { objectType: "ArrangementScene" as const, primaryKey: "entityId" },
  "update-stem-mix-state": { objectType: "StemMixState" as const, primaryKey: "entityId" },
  "save-step-pattern-override": { objectType: "StepPatternOverride" as const, primaryKey: "entityId" },
  "start-listening-session": { objectType: "ListeningSession" as const, primaryKey: "entityId" },
  "record-audio-feature-snapshot": { objectType: "AudioFeatureSnapshot" as const, primaryKey: "entityId" },
  "propose-generation": { objectType: "GenerationProposal" as const, primaryKey: "entityId" },
  "plan-deck-transition": { objectType: "DeckTransitionPlan" as const, primaryKey: "entityId" },
} as const;

export type DjActionApiName = keyof typeof ACTION_BINDINGS;

const CAMEL_TO_KEBAB = new Map<string, DjActionApiName>([
  ["registerStylePreset", "register-style-preset"],
  ["createSongArrangement", "create-song-arrangement"],
  ["saveArrangementScene", "save-arrangement-scene"],
  ["updateStemMixState", "update-stem-mix-state"],
  ["saveStepPatternOverride", "save-step-pattern-override"],
  ["startListeningSession", "start-listening-session"],
  ["recordAudioFeatureSnapshot", "record-audio-feature-snapshot"],
  ["proposeGeneration", "propose-generation"],
  ["planDeckTransition", "plan-deck-transition"],
]);

const SECRET_PATTERNS: readonly RegExp[] = [
  /\bsk-[A-Za-z0-9_-]{16,}\b/,
  /\b(?:ghp|gho|ghu|ghs|ghr)_[A-Za-z0-9_]{20,}\b/,
  /\bgithub_pat_[A-Za-z0-9_]{20,}\b/,
  /\blin_api_[A-Za-z0-9_]{16,}\b/,
  /\bAKIA[0-9A-Z]{16}\b/,
  /-----BEGIN (?:RSA |EC |ED25519 |OPENSSH )?PRIVATE KEY-----/,
];

const FORBIDDEN_CREDENTIAL_KEYS = new Set([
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

export interface LocalActionReceipt {
  readonly actionApiName: DjActionApiName;
  readonly objectType: TrackedObjectType;
  readonly primaryKeyValue: string;
  readonly executionMode: "VALIDATE_ONLY" | "VALIDATE_AND_EXECUTE";
  readonly validationDigest: string;
  readonly egressPermitted: false;
  readonly rawAudioBytesSent: 0;
  readonly recordedAt: string;
}

export interface LocalOntologyRecord {
  readonly __apiName: TrackedObjectType;
  readonly __primaryKey: string;
  readonly __title: string;
  readonly [key: string]: unknown;
}

export interface LocalStoreSnapshot {
  readonly version: number;
  readonly recordsByType: Record<TrackedObjectType, readonly LocalOntologyRecord[]>;
  readonly receipts: readonly LocalActionReceipt[];
}

type OntologyMetadataShape = {
  objectTypes?: Record<string, Record<string, unknown>>;
  actionTypes?: Record<string, Record<string, unknown>>;
  interfaceTypes?: Record<string, Record<string, unknown>>;
  queryTypes?: Record<string, Record<string, unknown>>;
  linkTypes?: Record<string, Record<string, unknown>>;
};

const metadata = ontologyMetadataRaw as OntologyMetadataShape;

/**
 * Pure deterministic SHA-256 hex digest using Web Crypto (`crypto.subtle`) when
 * available, falling back to Node-free SHA-256 implementation? Wait: both
 * modern browsers and Node 24 provide `globalThis.crypto.subtle`!
 */
export async function computeValidationDigest(
  payload: Record<string, unknown>,
): Promise<string> {
  const sorted: Record<string, unknown> = {};
  for (const k of Object.keys(payload).sort()) {
    if (k !== "validationDigest" && k !== "executionMode") {
      sorted[k] = payload[k];
    }
  }
  const bytes = new TextEncoder().encode(JSON.stringify(sorted));
  const digestBuf = await globalThis.crypto.subtle.digest("SHA-256", bytes);
  return Array.from(new Uint8Array(digestBuf))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

export function assertGreenCrossSafe(params: Record<string, unknown>): void {
  if (params.egressPermitted === true) {
    throw new Error("Green-Cross violation (ADR-2608130100): egressPermitted=true rejected fail-closed");
  }
  if (
    "rawAudioBytesSent" in params &&
    params.rawAudioBytesSent !== undefined &&
    params.rawAudioBytesSent !== 0
  ) {
    throw new Error("Green-Cross violation (ADR-2608130100): rawAudioBytesSent must be strictly 0");
  }
  if (params.usesCopyrightedSamplesOrMelodies === true) {
    throw new Error("Rights violation (JUN-1837): usesCopyrightedSamplesOrMelodies=true rejected fail-closed");
  }
  if (params.officialEndorsement === true) {
    throw new Error("Rights violation (JUN-1837): officialEndorsement=true rejected fail-closed");
  }
  if (
    "rightsStatus" in params &&
    params.rightsStatus !== undefined &&
    params.rightsStatus !== RIGHTS_STATUS_ORIGINAL
  ) {
    throw new Error(`Rights violation (JUN-1837): rightsStatus must be "${RIGHTS_STATUS_ORIGINAL}"`);
  }
  for (const field of ["stylePrompt", "generationPromptTemplate"] as const) {
    const val = params[field];
    if (typeof val === "string" && hasForbiddenCopyrightTerm(val)) {
      throw new Error(`Rights violation (JUN-1837): forbidden copyright/impersonation term in "${field}"`);
    }
  }
  for (const [k, v] of Object.entries(params)) {
    if (FORBIDDEN_CREDENTIAL_KEYS.has(k.toLowerCase())) {
      throw new Error(`Credential Cards violation (ADR-0093): forbidden key "${k}"`);
    }
    if (typeof v === "string") {
      for (const re of SECRET_PATTERNS) {
        if (re.test(v)) {
          throw new Error(`Credential Cards violation (ADR-0093): secret pattern in "${k}"`);
        }
      }
    }
  }
}

function buildObjectFullMetadata(objectType: string): Record<string, unknown> | null {
  const entry = metadata.objectTypes?.[objectType];
  if (!entry) return null;
  if ("objectType" in entry) return entry;
  return {
    objectType: entry,
    linkTypes: [],
    implementsInterfaces: [],
    implementsInterfaces2: [],
    sharedPropertyTypeMapping: {},
  };
}

function extractObjectSetSpec(
  node: Record<string, unknown> | undefined,
  wheres: Record<string, unknown>[] = [],
): { objectType: TrackedObjectType | ""; wheres: Record<string, unknown>[] } {
  if (!node || typeof node !== "object") return { objectType: "", wheres };
  if (node.where && typeof node.where === "object") {
    wheres.push(node.where as Record<string, unknown>);
  }
  if (typeof node.objectType === "string" && node.objectType) {
    return { objectType: node.objectType as TrackedObjectType, wheres };
  }
  if (node.objectSet && typeof node.objectSet === "object") {
    return extractObjectSetSpec(node.objectSet as Record<string, unknown>, wheres);
  }
  return { objectType: "", wheres };
}

function matchesWhereClause(
  record: LocalOntologyRecord,
  where: Record<string, unknown> | undefined,
): boolean {
  if (!where || typeof where !== "object") return true;
  const type = where.type;
  if (type === "and" && Array.isArray(where.value)) {
    return where.value.every((sub) => matchesWhereClause(record, sub as Record<string, unknown>));
  }
  if (type === "or" && Array.isArray(where.value)) {
    return where.value.some((sub) => matchesWhereClause(record, sub as Record<string, unknown>));
  }
  if (type === "not" && where.value && typeof where.value === "object") {
    return !matchesWhereClause(record, where.value as Record<string, unknown>);
  }
  if (type === "eq" && typeof where.field === "string") {
    return record[where.field] === where.value;
  }
  if (type === "contains" && typeof where.field === "string" && typeof where.value === "string") {
    return String(record[where.field] ?? "").toLowerCase().includes(where.value.toLowerCase());
  }
  if (type === "isNull" && typeof where.field === "string") {
    const isNull = record[where.field] === null || record[where.field] === undefined;
    return where.value === true ? isNull : !isNull;
  }
  return true;
}

export interface LocalOsdkRuntime {
  readonly client: Client;
  readonly ontologyRid: string;
  readonly subscribe: (listener: () => void) => () => void;
  readonly getSnapshot: () => LocalStoreSnapshot;
  readonly executeTwoPhaseAction: (
    actionApiName: DjActionApiName,
    paramsWithoutDigest: Record<string, unknown>,
  ) => Promise<{ ok: boolean; reason?: string; receipt?: LocalActionReceipt }>;
}

export function createLocalOsdkRuntime(): LocalOsdkRuntime {
  const stores = new Map<TrackedObjectType, Map<string, LocalOntologyRecord>>();
  for (const t of TRACKED_OBJECT_TYPES) stores.set(t, new Map());
  const receipts: LocalActionReceipt[] = [];
  const listeners = new Set<() => void>();
  let version = 0;

  const emit = () => {
    version++;
    for (const listener of listeners) listener();
  };

  const getSnapshot = (): LocalStoreSnapshot => ({
    version,
    recordsByType: {
      StructuralStylePreset: Array.from(stores.get("StructuralStylePreset")!.values()).reverse(),
      SongArrangement: Array.from(stores.get("SongArrangement")!.values()).reverse(),
      ArrangementScene: Array.from(stores.get("ArrangementScene")!.values()).reverse(),
      StemMixState: Array.from(stores.get("StemMixState")!.values()).reverse(),
      StepPatternOverride: Array.from(stores.get("StepPatternOverride")!.values()).reverse(),
      ListeningSession: Array.from(stores.get("ListeningSession")!.values()).reverse(),
      AudioFeatureSnapshot: Array.from(stores.get("AudioFeatureSnapshot")!.values()).reverse(),
      GenerationProposal: Array.from(stores.get("GenerationProposal")!.values()).reverse(),
      DeckTransitionPlan: Array.from(stores.get("DeckTransitionPlan")!.values()).reverse(),
    },
    receipts: receipts.slice().reverse(),
  });

  const validateAndMaybeApply = async (
    actionKey: DjActionApiName,
    mode: "VALIDATE_ONLY" | "VALIDATE_AND_EXECUTE",
    parameters: Record<string, unknown>,
  ): Promise<{ valid: boolean; reason?: string; receipt?: LocalActionReceipt }> => {
    const binding = ACTION_BINDINGS[actionKey];
    try {
      assertGreenCrossSafe(parameters);
    } catch (err) {
      return { valid: false, reason: err instanceof Error ? err.message : String(err) };
    }
    const pkVal = parameters[binding.primaryKey];
    if (typeof pkVal !== "string" || !pkVal.trim()) {
      return { valid: false, reason: `Missing required primary key "${binding.primaryKey}"` };
    }
    const expectedDigest = await computeValidationDigest(parameters);
    if (
      typeof parameters.validationDigest === "string" &&
      parameters.validationDigest.length > 0 &&
      parameters.validationDigest !== expectedDigest
    ) {
      return { valid: false, reason: "Validation digest mismatch between VALIDATE_ONLY and execute payload" };
    }
    const store = stores.get(binding.objectType)!;
    if (store.has(pkVal)) {
      return { valid: false, reason: `Duplicate ${binding.objectType} primary key: ${pkVal}` };
    }

    const now = new Date().toISOString();
    const receipt: LocalActionReceipt = {
      actionApiName: actionKey,
      objectType: binding.objectType,
      primaryKeyValue: pkVal,
      executionMode: mode,
      validationDigest: expectedDigest,
      egressPermitted: false,
      rawAudioBytesSent: 0,
      recordedAt: now,
    };

    if (mode === "VALIDATE_AND_EXECUTE") {
      const record: LocalOntologyRecord = {
        ...parameters,
        __apiName: binding.objectType,
        __primaryKey: pkVal,
        __title: pkVal,
        egressPermitted: false,
        rawAudioBytesSent: 0,
        executionMode: mode,
        validationDigest: expectedDigest,
        governanceStatus: "recorded",
        updatedAt: now,
      };
      store.set(pkVal, record);
      // Bound rolling snapshot memory while keeping sessions/proposals/plans intact.
      if (binding.objectType === "AudioFeatureSnapshot" && store.size > 120) {
        const oldestKey = store.keys().next().value;
        if (oldestKey) store.delete(oldestKey);
      }
      receipts.push(receipt);
      if (receipts.length > 240) receipts.shift();
      emit();
    }
    return { valid: true, receipt };
  };

  const localFetch: typeof fetch = async (input, init) => {
    const request = new Request(input, init);
    const url = new URL(request.url);
    if (url.origin !== ORIGIN) {
      throw new Error(`Green-Cross block: unexpected OSDK origin ${url.origin}`);
    }
    const path = url.pathname;

    // Ontology full metadata
    if (request.method === "GET" && path === `${ONTOLOGY_PATH}/fullMetadata`) {
      const objectTypes: Record<string, Record<string, unknown>> = {};
      for (const [k] of Object.entries(metadata.objectTypes ?? {})) {
        const built = buildObjectFullMetadata(k);
        if (built) objectTypes[k] = built;
      }
      return Response.json({
        ontology: {
          apiName: "cloudItonamiAppItonamiDaw",
          displayName: "KAMI DAW Ontology",
          description: "Local offline Foundry v2 ontology adapter for KAMI DJ",
          rid: $ontologyRid,
        },
        objectTypes,
        actionTypes: metadata.actionTypes ?? {},
        queryTypes: metadata.queryTypes ?? {},
        interfaceTypes: metadata.interfaceTypes ?? {},
        sharedPropertyTypes: {},
      });
    }

    // ObjectType metadata
    const objMetaMatch = new RegExp(`^${ONTOLOGY_PATH}/objectTypes/([^/]+)(/fullMetadata)?$`).exec(path);
    if (request.method === "GET" && objMetaMatch) {
      const typeName = decodeURIComponent(objMetaMatch[1]);
      const isFull = Boolean(objMetaMatch[2]);
      const entry = metadata.objectTypes?.[typeName];
      if (!entry) return Response.json({ errorName: "ObjectTypeNotFound" }, { status: 404 });
      return Response.json(isFull ? buildObjectFullMetadata(typeName) : entry);
    }

    // ActionType metadata
    const actMetaMatch = new RegExp(`^${ONTOLOGY_PATH}/actionTypes/([^/]+)$`).exec(path);
    if (request.method === "GET" && actMetaMatch) {
      const rawName = decodeURIComponent(actMetaMatch[1]);
      const resolved = CAMEL_TO_KEBAB.get(rawName) ?? (rawName as DjActionApiName);
      const entry = metadata.actionTypes?.[resolved];
      if (!entry) return Response.json({ errorName: "ActionTypeNotFound" }, { status: 404 });
      return Response.json(entry);
    }

    // List objects GET
    const listMatch = new RegExp(`^${ONTOLOGY_PATH}/objects/([^/]+)$`).exec(path);
    if (request.method === "GET" && listMatch) {
      const typeName = decodeURIComponent(listMatch[1]) as TrackedObjectType;
      const store = stores.get(typeName);
      const data = store ? Array.from(store.values()).reverse() : [];
      return Response.json({ data, totalCount: String(data.length) });
    }

    // Search objects POST
    const searchMatch = new RegExp(`^${ONTOLOGY_PATH}/objects/([^/]+)/search$`).exec(path);
    if (request.method === "POST" && searchMatch) {
      const typeName = decodeURIComponent(searchMatch[1]) as TrackedObjectType;
      const body = (await request.json().catch(() => ({}))) as {
        where?: Record<string, unknown>;
        pageSize?: number;
      };
      const store = stores.get(typeName);
      const all = store ? Array.from(store.values()).reverse() : [];
      const filtered = all.filter((r) => matchesWhereClause(r, body.where));
      const limit = typeof body.pageSize === "number" && body.pageSize > 0 ? body.pageSize : filtered.length;
      const data = filtered.slice(0, limit);
      return Response.json({ data, totalCount: String(filtered.length) });
    }

    // ObjectSets loadObjects & loadObjectsMultipleObjectTypes POST (used by useOsdkObjects / ObjectTable)
    if (
      request.method === "POST" &&
      (path === `${ONTOLOGY_PATH}/objectSets/loadObjects` ||
        path === `${ONTOLOGY_PATH}/objectSets/loadObjectsMultipleObjectTypes`)
    ) {
      const body = (await request.json().catch(() => ({}))) as {
        objectSet?: Record<string, unknown>;
        pageSize?: number;
      };
      const spec = extractObjectSetSpec(body.objectSet);
      const store = spec.objectType ? stores.get(spec.objectType) : undefined;
      const all = store ? Array.from(store.values()).reverse() : [];
      const filtered = all.filter((r) => spec.wheres.every((w) => matchesWhereClause(r, w)));
      const limit = typeof body.pageSize === "number" && body.pageSize > 0 ? body.pageSize : filtered.length;
      const data = filtered.slice(0, limit);
      return Response.json({
        data,
        totalCount: String(filtered.length),
        interfaceToObjectTypeMappings: {},
        interfaceToObjectTypeMappingsV2: {},
      });
    }

    // ObjectSets aggregate POST (optional safety response)
    if (request.method === "POST" && path === `${ONTOLOGY_PATH}/objectSets/aggregate`) {
      return Response.json({ excludedItems: 0, data: [] });
    }

    // Action apply POST
    const applyMatch = new RegExp(`^${ONTOLOGY_PATH}/actions/([^/]+)/apply$`).exec(path);
    if (request.method === "POST" && applyMatch) {
      const rawName = decodeURIComponent(applyMatch[1]);
      const actionKey = CAMEL_TO_KEBAB.get(rawName) ?? (rawName as DjActionApiName);
      if (!(actionKey in ACTION_BINDINGS)) {
        return Response.json({ errorName: "ActionTypeNotFound" }, { status: 404 });
      }
      const body = (await request.json()) as {
        parameters?: Record<string, unknown>;
        options?: { mode?: string };
      };
      const mode = body.options?.mode === "VALIDATE_ONLY" ? "VALIDATE_ONLY" : "VALIDATE_AND_EXECUTE";
      const result = await validateAndMaybeApply(actionKey, mode, body.parameters ?? {});
      return Response.json({
        validation: {
          result: result.valid ? "VALID" : "INVALID",
          submissionCriteria: result.valid
            ? []
            : [{ configuredFailureMessage: result.reason ?? "Rejected", result: "INVALID" }],
          parameters: {},
        },
        ...(result.valid && mode === "VALIDATE_AND_EXECUTE"
          ? {
              edits: {
                type: "edits",
                addedObjectCount: 1,
                modifiedObjectsCount: 0,
                deletedObjectsCount: 0,
                addedLinksCount: 0,
                deletedLinksCount: 0,
              },
            }
          : {}),
      });
    }

    return Response.json(
      { errorName: "NotImplementedLocally", path, method: request.method },
      { status: 404 },
    );
  };

  const client = createClient(ORIGIN, $ontologyRid, async () => "", undefined, localFetch);

  const executeTwoPhaseAction = async (
    actionApiName: DjActionApiName,
    paramsWithoutDigest: Record<string, unknown>,
  ): Promise<{ ok: boolean; reason?: string; receipt?: LocalActionReceipt }> => {
    const digest = await computeValidationDigest(paramsWithoutDigest);
    const baseParams: Record<string, unknown> = {
      ...paramsWithoutDigest,
      validationDigest: digest,
    };

    const valResp = await localFetch(`${ORIGIN}${ONTOLOGY_PATH}/actions/${actionApiName}/apply`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        parameters: { ...baseParams, executionMode: "VALIDATE_ONLY" },
        options: { mode: "VALIDATE_ONLY" },
      }),
    });
    const valJson = (await valResp.json()) as {
      validation?: {
        result?: string;
        submissionCriteria?: Array<{ configuredFailureMessage?: string }>;
      };
    };
    if (valJson.validation?.result !== "VALID") {
      return {
        ok: false,
        reason: valJson.validation?.submissionCriteria?.[0]?.configuredFailureMessage ?? "VALIDATE_ONLY failed",
      };
    }

    const execResult = await validateAndMaybeApply(actionApiName, "VALIDATE_AND_EXECUTE", {
      ...baseParams,
      executionMode: "VALIDATE_AND_EXECUTE",
    });
    if (!execResult.valid) {
      return { ok: false, reason: execResult.reason ?? "VALIDATE_AND_EXECUTE failed" };
    }
    return { ok: true, receipt: execResult.receipt };
  };

  return {
    client,
    ontologyRid: $ontologyRid,
    subscribe: (listener) => {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
    getSnapshot,
    executeTwoPhaseAction,
  };
}

let seedInFlight: WeakMap<LocalOsdkRuntime, Promise<void>> = new WeakMap();

export function seedCanonicalStylePresets(runtime: LocalOsdkRuntime): Promise<void> {
  const existingPromise = seedInFlight.get(runtime);
  if (existingPromise) return existingPromise;
  const promise = (async () => {
    const existingIds = new Set(
      runtime.getSnapshot().recordsByType.StructuralStylePreset.map((r) => r.__primaryKey),
    );
    const createdAt = new Date().toISOString();
    for (const preset of STYLE_PRESETS) {
      const entityId = `preset-${preset.presetId}`;
      if (existingIds.has(entityId)) continue;
      await runtime.executeTwoPhaseAction("register-style-preset", {
        entityId,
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
        rawAudioBytesSent: 0,
        governanceStatus: "recorded",
        createdAt,
      });
    }
  })();
  seedInFlight.set(runtime, promise);
  return promise;
}
