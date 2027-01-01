import {
  type InterfaceType,
  type ObjectType,
  OntologyEntityTypeEnum,
  defineCreateObjectAction,
  defineLink,
  defineObject,
  importOntologyEntity,
  importSharedPropertyType,
} from "@osdk/maker";

const str = () => ({ type: "string" as const });
const int = () => ({ type: "integer" as const });
const dbl = () => ({ type: "double" as const });
const bool = () => ({ type: "boolean" as const });
const ts = () => ({ type: "timestamp" as const });

const oneOf = (values: readonly string[]) => ({
  type: "oneOf" as const,
  oneOf: values.map((value) => ({
    label: value,
    value: { type: "string" as const, string: value },
  })),
});

const reqStr = () => ({ customParameterType: "string" as const, required: true });
const reqInt = () => ({ customParameterType: "integer" as const, required: true });
const reqDbl = () => ({ customParameterType: "double" as const, required: true });
const reqBool = () => ({ customParameterType: "boolean" as const, required: true });
const reqTs = () => ({ customParameterType: "timestamp" as const, required: true });
const optStr = () => ({ customParameterType: "string" as const, required: false });
const optInt = () => ({ customParameterType: "integer" as const, required: false });
const optDbl = () => ({ customParameterType: "double" as const, required: false });
const optBool = () => ({ customParameterType: "boolean" as const, required: false });
const reqChoice = (values: readonly string[]) => ({
  customParameterType: "string" as const,
  required: true,
  allowedValues: oneOf(values),
});

// Canonical SharedPropertyTypes imported from com-junkawasaki/west-manifest governance-core (zero local duplication)
export const sptValidationDigest = importSharedPropertyType({
  apiName: "validationDigest",
  packageName: "gov",
  typeHint: "string",
});
export const sptExecutionMode = importSharedPropertyType({
  apiName: "executionMode",
  packageName: "gov",
  typeHint: "string",
});
export const sptEgressPermitted = importSharedPropertyType({
  apiName: "egressPermitted",
  packageName: "gov",
  typeHint: "boolean",
});
export const sptGovernanceStatus = importSharedPropertyType({
  apiName: "governanceStatus",
  packageName: "gov",
  typeHint: "string",
});

// Canonical InterfaceType imported from west-manifest.governance-core
export const extDomainGovernedArtifact = {
  __type: OntologyEntityTypeEnum.INTERFACE_TYPE,
  apiName: "gov.DomainGovernedArtifact",
  displayMetadata: {
    displayName: "DomainGovernedArtifact",
    description: "Canonical governed artifact interface imported from west-manifest governance-core.",
  },
  status: { type: "active" as const },
  extendsInterfaces: [],
  links: [],
  propertiesV2: {
    "gov.validationDigest": { required: true, sharedPropertyType: sptValidationDigest },
    "gov.executionMode": { required: true, sharedPropertyType: sptExecutionMode },
    "gov.egressPermitted": { required: true, sharedPropertyType: sptEgressPermitted },
    "gov.governanceStatus": { required: true, sharedPropertyType: sptGovernanceStatus },
  },
  propertiesV3: {
    "gov.validationDigest": { required: true, sharedPropertyType: sptValidationDigest },
    "gov.executionMode": { required: true, sharedPropertyType: sptExecutionMode },
    "gov.egressPermitted": { required: true, sharedPropertyType: sptEgressPermitted },
    "gov.governanceStatus": { required: true, sharedPropertyType: sptGovernanceStatus },
  },
} as const;
importOntologyEntity(extDomainGovernedArtifact as unknown as Parameters<typeof importOntologyEntity>[0]);

// Canonical parent ObjectTypes imported for cross-ontology defineLink
export const extRepositoryAnchor = {
  __type: OntologyEntityTypeEnum.OBJECT_TYPE,
  apiName: "gov.RepositoryAnchor",
  displayName: "Repository Anchor",
  pluralDisplayName: "Repository Anchors",
  primaryKeyPropertyApiName: "repoId",
  titlePropertyApiName: "repoId",
  properties: [
    { apiName: "repoId", type: "string", displayName: "Repository ID" },
    { apiName: "org", type: "string", displayName: "Owned Organization" },
    { apiName: "verificationState", type: "string", displayName: "Verification State" },
  ],
} as const;
importOntologyEntity(extRepositoryAnchor as unknown as Parameters<typeof importOntologyEntity>[0]);

export const extCanonicalParent = {
  __type: OntologyEntityTypeEnum.OBJECT_TYPE,
  apiName: "oac.SekaiShushuDomain",
  displayName: "Sekai Shushu Domain",
  pluralDisplayName: "Sekai Shushu Domains",
  primaryKeyPropertyApiName: "domainId",
  titlePropertyApiName: "domainId",
  properties: [
    { apiName: "domainId", type: "string", displayName: "Canonical Parent ID" },
    { apiName: "canonicalCode", type: "string", displayName: "Canonical Code" },
  ],
} as const;
importOntologyEntity(extCanonicalParent as unknown as Parameters<typeof importOntologyEntity>[0]);

const interfaceMapping = [
  {
    implements: extDomainGovernedArtifact as unknown as InterfaceType,
    propertyMapping: [
      { interfaceProperty: "gov.validationDigest", mapsTo: "validationDigest" },
      { interfaceProperty: "gov.executionMode", mapsTo: "executionMode" },
      { interfaceProperty: "gov.egressPermitted", mapsTo: "egressPermitted" },
      { interfaceProperty: "gov.governanceStatus", mapsTo: "governanceStatus" },
    ],
  },
];

export const objPluginPackage = defineObject({
  apiName: "PluginPackage",
  displayName: "Plugin Package",
  pluralDisplayName: "Plugin Packages",
  description: "A distributable audio-processing plugin artifact registered in the DAW workspace.",
  primaryKeyPropertyApiName: "entityId",
  titlePropertyApiName: "entityId",
  implementsInterfaces: interfaceMapping,
  properties: {
    entityId: str(),
    packageName: str(),
    version: str(),
    publisherId: str(),
    isInstalled: bool(),
    installedAt: ts(),
    repositoryAnchorId: str(),
    canonicalTargetId: str(),
    ontologyVerificationState: str(),
    validationDigest: { type: "string" as const, sharedPropertyType: sptValidationDigest },
    executionMode: { type: "string" as const, sharedPropertyType: sptExecutionMode },
    egressPermitted: { type: "boolean" as const, sharedPropertyType: sptEgressPermitted },
    governanceStatus: { type: "string" as const, sharedPropertyType: sptGovernanceStatus },
    createdAt: ts(),
    updatedAt: ts(),
  },
});

export const objAudioObjectBed = defineObject({
  apiName: "AudioObjectBed",
  displayName: "Audio Object Bed",
  pluralDisplayName: "Audio Object Beds",
  description: "An immersive audio bed configuration (stereo, 5.1, or 7.1.4) with normalized coordinates per ITU-R BS.2076-3.",
  primaryKeyPropertyApiName: "entityId",
  titlePropertyApiName: "entityId",
  implementsInterfaces: interfaceMapping,
  properties: {
    entityId: str(),
    bedFormat: str(),
    channelCount: int(),
    sampleRateHz: int(),
    admMetadataId: str(),
    lastValidatedAt: ts(),
    isValidated: bool(),
    repositoryAnchorId: str(),
    canonicalTargetId: str(),
    ontologyVerificationState: str(),
    validationDigest: { type: "string" as const, sharedPropertyType: sptValidationDigest },
    executionMode: { type: "string" as const, sharedPropertyType: sptExecutionMode },
    egressPermitted: { type: "boolean" as const, sharedPropertyType: sptEgressPermitted },
    governanceStatus: { type: "string" as const, sharedPropertyType: sptGovernanceStatus },
    createdAt: ts(),
    updatedAt: ts(),
  },
});

export const objPublisherTrustRecord = defineObject({
  apiName: "PublisherTrustRecord",
  displayName: "Publisher Trust Record",
  pluralDisplayName: "Publisher Trust Records",
  description: "A trust record for a plugin publisher, including revocation list state and signing-key fingerprint.",
  primaryKeyPropertyApiName: "entityId",
  titlePropertyApiName: "entityId",
  implementsInterfaces: interfaceMapping,
  properties: {
    entityId: str(),
    publisherId: str(),
    signingKeyFingerprint: str(),
    trustVersion: int(),
    revocationListIssuedAt: ts(),
    revocationListNextUpdateAt: ts(),
    isRevoked: bool(),
    repositoryAnchorId: str(),
    canonicalTargetId: str(),
    ontologyVerificationState: str(),
    validationDigest: { type: "string" as const, sharedPropertyType: sptValidationDigest },
    executionMode: { type: "string" as const, sharedPropertyType: sptExecutionMode },
    egressPermitted: { type: "boolean" as const, sharedPropertyType: sptEgressPermitted },
    governanceStatus: { type: "string" as const, sharedPropertyType: sptGovernanceStatus },
    createdAt: ts(),
    updatedAt: ts(),
  },
});

export const objKeyRotationRecord = defineObject({
  apiName: "KeyRotationRecord",
  displayName: "Key Rotation Record",
  pluralDisplayName: "Key Rotation Records",
  description: "A compare-and-swap key rotation event for a trusted publisher's signing key.",
  primaryKeyPropertyApiName: "entityId",
  titlePropertyApiName: "entityId",
  implementsInterfaces: interfaceMapping,
  properties: {
    entityId: str(),
    previousFingerprint: str(),
    newFingerprint: str(),
    rotatedAt: ts(),
    casMatched: bool(),
    retainedFingerprints: str(),
    repositoryAnchorId: str(),
    canonicalTargetId: str(),
    ontologyVerificationState: str(),
    validationDigest: { type: "string" as const, sharedPropertyType: sptValidationDigest },
    executionMode: { type: "string" as const, sharedPropertyType: sptExecutionMode },
    egressPermitted: { type: "boolean" as const, sharedPropertyType: sptEgressPermitted },
    governanceStatus: { type: "string" as const, sharedPropertyType: sptGovernanceStatus },
    createdAt: ts(),
    updatedAt: ts(),
  },
});

export const objWorkspaceSession = defineObject({
  apiName: "WorkspaceSession",
  displayName: "Workspace Session",
  pluralDisplayName: "Workspace Sessions",
  description: "An active DAW workspace session tracking open state, media/render context, and plugin load status.",
  primaryKeyPropertyApiName: "entityId",
  titlePropertyApiName: "entityId",
  implementsInterfaces: interfaceMapping,
  properties: {
    entityId: str(),
    sessionName: str(),
    openedAt: ts(),
    lastActiveAt: ts(),
    isActive: bool(),
    renderEngine: str(),
    repositoryAnchorId: str(),
    canonicalTargetId: str(),
    ontologyVerificationState: str(),
    validationDigest: { type: "string" as const, sharedPropertyType: sptValidationDigest },
    executionMode: { type: "string" as const, sharedPropertyType: sptExecutionMode },
    egressPermitted: { type: "boolean" as const, sharedPropertyType: sptEgressPermitted },
    governanceStatus: { type: "string" as const, sharedPropertyType: sptGovernanceStatus },
    createdAt: ts(),
    updatedAt: ts(),
  },
});

export const objAssetSource = defineObject({
  apiName: "AssetSource",
  displayName: "Asset Source",
  pluralDisplayName: "Asset Sources",
  description: "An external or local audio asset source registered for ingestion into the DAW workspace.",
  primaryKeyPropertyApiName: "entityId",
  titlePropertyApiName: "entityId",
  implementsInterfaces: interfaceMapping,
  properties: {
    entityId: str(),
    sourceUri: str(),
    sourceType: str(),
    format: str(),
    ingestedAt: ts(),
    isIngestible: bool(),
    repositoryAnchorId: str(),
    canonicalTargetId: str(),
    ontologyVerificationState: str(),
    validationDigest: { type: "string" as const, sharedPropertyType: sptValidationDigest },
    executionMode: { type: "string" as const, sharedPropertyType: sptExecutionMode },
    egressPermitted: { type: "boolean" as const, sharedPropertyType: sptEgressPermitted },
    governanceStatus: { type: "string" as const, sharedPropertyType: sptGovernanceStatus },
    createdAt: ts(),
    updatedAt: ts(),
  },
});

export const linkPluginPackagePublisherTrust = defineLink({
  apiName: "pluginPackagePublisherTrust",
  one: {
    object: objPluginPackage,
    metadata: {
      apiName: "trustRecords",
      displayName: "trustRecords",
      pluralDisplayName: "trustRecords",
      visibility: "NORMAL",
    },
  },
  toMany: {
    object: objPublisherTrustRecord,
    metadata: {
      apiName: "pluginPackages",
      displayName: "pluginPackages",
      pluralDisplayName: "pluginPackages",
      visibility: "NORMAL",
    },
  },
  manyForeignKeyProperty: "entityId",
});

export const linkPublisherTrustKeyRotation = defineLink({
  apiName: "publisherTrustKeyRotation",
  one: {
    object: objPublisherTrustRecord,
    metadata: {
      apiName: "rotationRecords",
      displayName: "rotationRecords",
      pluralDisplayName: "rotationRecords",
      visibility: "NORMAL",
    },
  },
  toMany: {
    object: objKeyRotationRecord,
    metadata: {
      apiName: "trustRecord",
      displayName: "trustRecord",
      pluralDisplayName: "trustRecord",
      visibility: "NORMAL",
    },
  },
  manyForeignKeyProperty: "entityId",
});

export const linkWorkspaceSessionAudioObjectBed = defineLink({
  apiName: "workspaceSessionAudioObjectBed",
  one: {
    object: objWorkspaceSession,
    metadata: {
      apiName: "audioObjectBeds",
      displayName: "audioObjectBeds",
      pluralDisplayName: "audioObjectBeds",
      visibility: "NORMAL",
    },
  },
  toMany: {
    object: objAudioObjectBed,
    metadata: {
      apiName: "workspaceSession",
      displayName: "workspaceSession",
      pluralDisplayName: "workspaceSession",
      visibility: "NORMAL",
    },
  },
  manyForeignKeyProperty: "entityId",
});

export const linkWorkspaceSessionAssetSource = defineLink({
  apiName: "workspaceSessionAssetSource",
  one: {
    object: objWorkspaceSession,
    metadata: {
      apiName: "assetSources",
      displayName: "assetSources",
      pluralDisplayName: "assetSources",
      visibility: "NORMAL",
    },
  },
  toMany: {
    object: objAssetSource,
    metadata: {
      apiName: "workspaceSession",
      displayName: "workspaceSession",
      pluralDisplayName: "workspaceSession",
      visibility: "NORMAL",
    },
  },
  manyForeignKeyProperty: "entityId",
});

export const linkPluginPackageWorkspaceSession = defineLink({
  apiName: "pluginPackageWorkspaceSession",
  one: {
    object: objPluginPackage,
    metadata: {
      apiName: "workspaceSessions",
      displayName: "workspaceSessions",
      pluralDisplayName: "workspaceSessions",
      visibility: "NORMAL",
    },
  },
  toMany: {
    object: objWorkspaceSession,
    metadata: {
      apiName: "pluginPackage",
      displayName: "pluginPackage",
      pluralDisplayName: "pluginPackage",
      visibility: "NORMAL",
    },
  },
  manyForeignKeyProperty: "entityId",
});

export const linkToRepositoryAnchor = defineLink({
  apiName: "kamiDawOntologyToRepositoryAnchor",
  one: {
    object: extRepositoryAnchor as unknown as ObjectType,
    metadata: {
      apiName: "kamiDawOntologyGovernedRecords",
      displayName: "kamiDawOntologyGovernedRecords",
      pluralDisplayName: "kamiDawOntologyGovernedRecords",
      visibility: "NORMAL",
    },
  },
  toMany: {
    object: objPluginPackage,
    metadata: {
      apiName: "repositoryAnchor",
      displayName: "repositoryAnchor",
      pluralDisplayName: "repositoryAnchor",
      visibility: "NORMAL",
    },
  },
  manyForeignKeyProperty: "repositoryAnchorId",
});

export const linkToCanonicalParent = defineLink({
  apiName: "kamiDawOntologyToCanonicalParent",
  one: {
    object: extCanonicalParent as unknown as ObjectType,
    metadata: {
      apiName: "kamiDawOntologyDomainItems",
      displayName: "kamiDawOntologyDomainItems",
      pluralDisplayName: "kamiDawOntologyDomainItems",
      visibility: "NORMAL",
    },
  },
  toMany: {
    object: objPluginPackage,
    metadata: {
      apiName: "canonicalDomain",
      displayName: "canonicalDomain",
      pluralDisplayName: "canonicalDomain",
      visibility: "NORMAL",
    },
  },
  manyForeignKeyProperty: "canonicalTargetId",
});

export const actionInstallPluginPackage = defineCreateObjectAction({
  objectType: objPluginPackage,
  apiName: "install-plugin-package",
  displayName: "Install Plugin Package",
  description: "Installs a plugin package into the workspace, validating publisher trust and setting execution mode.",
  status: "active",
  parameterConfiguration: {
    entityId: reqStr(),
    packageName: reqStr(),
    version: reqStr(),
    publisherId: reqStr(),
    egressPermitted: reqBool(),
    executionMode: reqChoice(["VALIDATE_ONLY", "VALIDATE_AND_EXECUTE"]),
    validationDigest: reqStr(),
    governanceStatus: reqChoice(["admitted", "passed", "recorded", "blocked"]),
    createdAt: reqTs(),
  },
});

export const actionOpenWorkspaceSession = defineCreateObjectAction({
  objectType: objWorkspaceSession,
  apiName: "open-workspace-session",
  displayName: "Open Workspace Session",
  description: "Opens a new DAW workspace session and initializes the render engine context.",
  status: "active",
  parameterConfiguration: {
    entityId: reqStr(),
    sessionName: reqStr(),
    openedAt: reqTs(),
    lastActiveAt: reqTs(),
    egressPermitted: reqBool(),
    executionMode: reqChoice(["VALIDATE_ONLY", "VALIDATE_AND_EXECUTE"]),
    validationDigest: reqStr(),
    governanceStatus: reqChoice(["admitted", "passed", "recorded", "blocked"]),
    createdAt: reqTs(),
  },
});

export const actionRevokePublisherTrust = defineCreateObjectAction({
  objectType: objPublisherTrustRecord,
  apiName: "revoke-publisher-trust",
  displayName: "Revoke Publisher Trust",
  description: "Marks a publisher trust record as revoked, disables associated plugins, and records the revocation timestamp.",
  status: "active",
  parameterConfiguration: {
    entityId: reqStr(),
    publisherId: reqStr(),
    signingKeyFingerprint: reqStr(),
    trustVersion: reqInt(),
    egressPermitted: reqBool(),
    executionMode: reqChoice(["VALIDATE_ONLY", "VALIDATE_AND_EXECUTE"]),
    validationDigest: reqStr(),
    governanceStatus: reqChoice(["admitted", "passed", "recorded", "blocked"]),
    createdAt: reqTs(),
  },
});

export const actionRotateSigningKey = defineCreateObjectAction({
  objectType: objKeyRotationRecord,
  apiName: "rotate-signing-key",
  displayName: "Rotate Signing Key",
  description: "Performs a compare-and-swap key rotation, verifying the current fingerprint matches before replacement.",
  status: "active",
  parameterConfiguration: {
    entityId: reqStr(),
    previousFingerprint: reqStr(),
    newFingerprint: reqStr(),
    rotatedAt: reqTs(),
    egressPermitted: reqBool(),
    executionMode: reqChoice(["VALIDATE_ONLY", "VALIDATE_AND_EXECUTE"]),
    validationDigest: reqStr(),
    governanceStatus: reqChoice(["admitted", "passed", "recorded", "blocked"]),
    createdAt: reqTs(),
  },
});

export const actionValidateBedCoordinates = defineCreateObjectAction({
  objectType: objAudioObjectBed,
  apiName: "validate-bed-coordinates",
  displayName: "Validate Bed Coordinates",
  description: "Validates normalized audio-object coordinates against ITU-R BS.2076-3 ADM metadata requirements.",
  status: "active",
  parameterConfiguration: {
    entityId: reqStr(),
    bedFormat: reqStr(),
    channelCount: reqInt(),
    sampleRateHz: reqInt(),
    egressPermitted: reqBool(),
    executionMode: reqChoice(["VALIDATE_ONLY", "VALIDATE_AND_EXECUTE"]),
    validationDigest: reqStr(),
    governanceStatus: reqChoice(["admitted", "passed", "recorded", "blocked"]),
    createdAt: reqTs(),
  },
});

export const actionIngestAssetSource = defineCreateObjectAction({
  objectType: objAssetSource,
  apiName: "ingest-asset-source",
  displayName: "Ingest Asset Source",
  description: "Ingests an external or local audio asset source into the DAW workspace for processing.",
  status: "active",
  parameterConfiguration: {
    entityId: reqStr(),
    sourceUri: reqStr(),
    sourceType: reqStr(),
    format: reqStr(),
    egressPermitted: reqBool(),
    executionMode: reqChoice(["VALIDATE_ONLY", "VALIDATE_AND_EXECUTE"]),
    validationDigest: reqStr(),
    governanceStatus: reqChoice(["admitted", "passed", "recorded", "blocked"]),
    createdAt: reqTs(),
  },
});

// --- AWAI-5008: AI DJ Listen -> Propose -> Generate -> Mix Ontology ---

export const objListeningSession = defineObject({
  apiName: "ListeningSession",
  displayName: "Listening Session",
  pluralDisplayName: "Listening Sessions",
  description: "A local acoustic listening session (microphone, room loop, or imported track) with rawAudioBytesSent strictly equal to 0.",
  primaryKeyPropertyApiName: "entityId",
  titlePropertyApiName: "entityId",
  implementsInterfaces: interfaceMapping,
  properties: {
    entityId: str(),
    workspaceSessionId: str(),
    sourceMode: str(),
    isActive: bool(),
    rawAudioBytesSent: int(),
    startedAt: ts(),
    stoppedAt: ts(),
    repositoryAnchorId: str(),
    canonicalTargetId: str(),
    ontologyVerificationState: str(),
    validationDigest: { type: "string" as const, sharedPropertyType: sptValidationDigest },
    executionMode: { type: "string" as const, sharedPropertyType: sptExecutionMode },
    egressPermitted: { type: "boolean" as const, sharedPropertyType: sptEgressPermitted },
    governanceStatus: { type: "string" as const, sharedPropertyType: sptGovernanceStatus },
    createdAt: ts(),
    updatedAt: ts(),
  },
});

export const objAudioFeatureSnapshot = defineObject({
  apiName: "AudioFeatureSnapshot",
  displayName: "Audio Feature Snapshot",
  pluralDisplayName: "Audio Feature Snapshots",
  description: "Derived local acoustic features extracted from a listening session without storing or transmitting raw audio.",
  primaryKeyPropertyApiName: "entityId",
  titlePropertyApiName: "entityId",
  implementsInterfaces: interfaceMapping,
  properties: {
    entityId: str(),
    listeningSessionId: str(),
    rmsLinear: dbl(),
    rmsDbfs: dbl(),
    spectralCentroidHz: dbl(),
    bandLowRatio: dbl(),
    bandMidRatio: dbl(),
    bandHighRatio: dbl(),
    onsetDensity: dbl(),
    estimatedBpm: dbl(),
    bpmConfidence: dbl(),
    bpmStatus: str(),
    estimatedKey: str(),
    keyConfidence: dbl(),
    keyStatus: str(),
    rawAudioBytesSent: int(),
    observedAt: ts(),
    repositoryAnchorId: str(),
    canonicalTargetId: str(),
    ontologyVerificationState: str(),
    validationDigest: { type: "string" as const, sharedPropertyType: sptValidationDigest },
    executionMode: { type: "string" as const, sharedPropertyType: sptExecutionMode },
    egressPermitted: { type: "boolean" as const, sharedPropertyType: sptEgressPermitted },
    governanceStatus: { type: "string" as const, sharedPropertyType: sptGovernanceStatus },
    createdAt: ts(),
    updatedAt: ts(),
  },
});

export const objGenerationProposal = defineObject({
  apiName: "GenerationProposal",
  displayName: "Generation Proposal",
  pluralDisplayName: "Generation Proposals",
  description: "A Green-Cross-safe, artist-free music generation proposal derived from local acoustic features.",
  primaryKeyPropertyApiName: "entityId",
  titlePropertyApiName: "entityId",
  implementsInterfaces: interfaceMapping,
  properties: {
    entityId: str(),
    featureSnapshotId: str(),
    bpm: dbl(),
    musicalKey: str(),
    energy: dbl(),
    stylePrompt: str(),
    durationSec: int(),
    seed: int(),
    model: str(),
    epistemicStatus: str(),
    egressMode: str(),
    rawAudioBytesSent: int(),
    stylePresetId: str(),
    section: str(),
    timeSignature: str(),
    swingPercent: dbl(),
    bars: int(),
    targetDeck: str(),
    rightsStatus: str(),
    usesCopyrightedSamplesOrMelodies: bool(),
    officialEndorsement: bool(),
    repositoryAnchorId: str(),
    canonicalTargetId: str(),
    ontologyVerificationState: str(),
    validationDigest: { type: "string" as const, sharedPropertyType: sptValidationDigest },
    executionMode: { type: "string" as const, sharedPropertyType: sptExecutionMode },
    egressPermitted: { type: "boolean" as const, sharedPropertyType: sptEgressPermitted },
    governanceStatus: { type: "string" as const, sharedPropertyType: sptGovernanceStatus },
    createdAt: ts(),
    updatedAt: ts(),
  },
});

export const objDeckTransitionPlan = defineObject({
  apiName: "DeckTransitionPlan",
  displayName: "Deck Transition Plan",
  pluralDisplayName: "Deck Transition Plans",
  description: "A bounded 2-deck DJ transition plan controlling playbackRate sync, equal-power crossfade, filter cutoff, and loop bars.",
  primaryKeyPropertyApiName: "entityId",
  titlePropertyApiName: "entityId",
  implementsInterfaces: interfaceMapping,
  properties: {
    entityId: str(),
    proposalId: str(),
    playbackRate: dbl(),
    crossfadeSec: dbl(),
    crossfadeCurve: str(),
    filterCutoffHz: dbl(),
    loopBars: int(),
    epistemicStatus: str(),
    rawAudioBytesSent: int(),
    repositoryAnchorId: str(),
    canonicalTargetId: str(),
    ontologyVerificationState: str(),
    validationDigest: { type: "string" as const, sharedPropertyType: sptValidationDigest },
    executionMode: { type: "string" as const, sharedPropertyType: sptExecutionMode },
    egressPermitted: { type: "boolean" as const, sharedPropertyType: sptEgressPermitted },
    governanceStatus: { type: "string" as const, sharedPropertyType: sptGovernanceStatus },
    createdAt: ts(),
    updatedAt: ts(),
  },
});

export const objStructuralStylePreset = defineObject({
  apiName: "StructuralStylePreset",
  displayName: "Structural Style Preset",
  pluralDisplayName: "Structural Style Presets",
  description: "An original, non-infringing procedural musical-structure preset (AWAI-5114 / JUN-1837).",
  primaryKeyPropertyApiName: "entityId",
  titlePropertyApiName: "entityId",
  implementsInterfaces: interfaceMapping,
  properties: {
    entityId: str(),
    presetId: str(),
    labelJa: str(),
    labelEn: str(),
    family: str(),
    timeSignature: str(),
    bpmMin: dbl(),
    bpmMax: dbl(),
    defaultBpm: dbl(),
    swingPercent: dbl(),
    preferredCamelotKeys: str(),
    rightsStatus: str(),
    usesCopyrightedSamplesOrMelodies: bool(),
    officialEndorsement: bool(),
    generationPromptTemplate: str(),
    repositoryAnchorId: str(),
    canonicalTargetId: str(),
    ontologyVerificationState: str(),
    validationDigest: { type: "string" as const, sharedPropertyType: sptValidationDigest },
    executionMode: { type: "string" as const, sharedPropertyType: sptExecutionMode },
    egressPermitted: { type: "boolean" as const, sharedPropertyType: sptEgressPermitted },
    governanceStatus: { type: "string" as const, sharedPropertyType: sptGovernanceStatus },
    createdAt: ts(),
    updatedAt: ts(),
  },
});

export const linkWorkspaceSessionListeningSession = defineLink({
  apiName: "workspaceSessionListeningSession",
  one: {
    object: objWorkspaceSession,
    metadata: {
      apiName: "listeningSessions",
      displayName: "listeningSessions",
      pluralDisplayName: "listeningSessions",
      visibility: "NORMAL",
    },
  },
  toMany: {
    object: objListeningSession,
    metadata: {
      apiName: "workspaceSession",
      displayName: "workspaceSession",
      pluralDisplayName: "workspaceSession",
      visibility: "NORMAL",
    },
  },
  manyForeignKeyProperty: "workspaceSessionId",
});

export const linkListeningSessionFeatureSnapshot = defineLink({
  apiName: "listeningSessionFeatureSnapshot",
  one: {
    object: objListeningSession,
    metadata: {
      apiName: "featureSnapshots",
      displayName: "featureSnapshots",
      pluralDisplayName: "featureSnapshots",
      visibility: "NORMAL",
    },
  },
  toMany: {
    object: objAudioFeatureSnapshot,
    metadata: {
      apiName: "listeningSession",
      displayName: "listeningSession",
      pluralDisplayName: "listeningSession",
      visibility: "NORMAL",
    },
  },
  manyForeignKeyProperty: "listeningSessionId",
});

export const linkFeatureSnapshotGenerationProposal = defineLink({
  apiName: "featureSnapshotGenerationProposal",
  one: {
    object: objAudioFeatureSnapshot,
    metadata: {
      apiName: "generationProposals",
      displayName: "generationProposals",
      pluralDisplayName: "generationProposals",
      visibility: "NORMAL",
    },
  },
  toMany: {
    object: objGenerationProposal,
    metadata: {
      apiName: "featureSnapshot",
      displayName: "featureSnapshot",
      pluralDisplayName: "featureSnapshot",
      visibility: "NORMAL",
    },
  },
  manyForeignKeyProperty: "featureSnapshotId",
});

export const linkGenerationProposalDeckTransitionPlan = defineLink({
  apiName: "generationProposalDeckTransitionPlan",
  one: {
    object: objGenerationProposal,
    metadata: {
      apiName: "deckTransitionPlans",
      displayName: "deckTransitionPlans",
      pluralDisplayName: "deckTransitionPlans",
      visibility: "NORMAL",
    },
  },
  toMany: {
    object: objDeckTransitionPlan,
    metadata: {
      apiName: "generationProposal",
      displayName: "generationProposal",
      pluralDisplayName: "generationProposal",
      visibility: "NORMAL",
    },
  },
  manyForeignKeyProperty: "proposalId",
});

export const linkStructuralStylePresetGenerationProposal = defineLink({
  apiName: "structuralStylePresetGenerationProposal",
  one: {
    object: objStructuralStylePreset,
    metadata: {
      apiName: "generationProposals",
      displayName: "generationProposals",
      pluralDisplayName: "generationProposals",
      visibility: "NORMAL",
    },
  },
  toMany: {
    object: objGenerationProposal,
    metadata: {
      apiName: "structuralStylePreset",
      displayName: "structuralStylePreset",
      pluralDisplayName: "structuralStylePreset",
      visibility: "NORMAL",
    },
  },
  manyForeignKeyProperty: "stylePresetId",
});

export const actionStartListeningSession = defineCreateObjectAction({
  objectType: objListeningSession,
  apiName: "start-listening-session",
  displayName: "Start Listening Session",
  description: "Registers a local acoustic listening session with rawAudioBytesSent strictly equal to 0.",
  status: "active",
  parameterConfiguration: {
    entityId: reqStr(),
    workspaceSessionId: reqStr(),
    sourceMode: reqChoice(["microphone", "room-loop", "imported-track"]),
    rawAudioBytesSent: reqInt(),
    startedAt: reqTs(),
    egressPermitted: reqBool(),
    executionMode: reqChoice(["VALIDATE_ONLY", "VALIDATE_AND_EXECUTE"]),
    validationDigest: reqStr(),
    governanceStatus: reqChoice(["admitted", "passed", "recorded", "blocked"]),
    createdAt: reqTs(),
  },
});

export const actionRecordAudioFeatureSnapshot = defineCreateObjectAction({
  objectType: objAudioFeatureSnapshot,
  apiName: "record-audio-feature-snapshot",
  displayName: "Record Audio Feature Snapshot",
  description: "Records derived local acoustic features without storing or sending raw audio bytes.",
  status: "active",
  parameterConfiguration: {
    entityId: reqStr(),
    listeningSessionId: reqStr(),
    rmsLinear: reqDbl(),
    rmsDbfs: reqDbl(),
    spectralCentroidHz: reqDbl(),
    estimatedBpm: optDbl(),
    bpmStatus: reqChoice(["hypothesis", "unmeasured"]),
    estimatedKey: optStr(),
    keyStatus: reqChoice(["hypothesis", "unmeasured"]),
    rawAudioBytesSent: reqInt(),
    observedAt: reqTs(),
    egressPermitted: reqBool(),
    executionMode: reqChoice(["VALIDATE_ONLY", "VALIDATE_AND_EXECUTE"]),
    validationDigest: reqStr(),
    governanceStatus: reqChoice(["admitted", "passed", "recorded", "blocked"]),
    createdAt: reqTs(),
  },
});

export const actionProposeGeneration = defineCreateObjectAction({
  objectType: objGenerationProposal,
  apiName: "propose-generation",
  displayName: "Propose Generation",
  description: "Creates a deterministic, artist-free generation proposal bound to a local feature snapshot.",
  status: "active",
  parameterConfiguration: {
    entityId: reqStr(),
    featureSnapshotId: reqStr(),
    bpm: optDbl(),
    musicalKey: optStr(),
    energy: reqDbl(),
    stylePrompt: reqStr(),
    durationSec: reqInt(),
    seed: reqInt(),
    model: reqChoice(["procedural-synth", "offline-synth-preview", "musicgen-small"]),
    epistemicStatus: reqChoice(["hypothesis"]),
    egressMode: reqChoice(["egress-off", "loopback-bridge"]),
    rawAudioBytesSent: reqInt(),
    stylePresetId: optStr(),
    section: optStr(),
    timeSignature: optStr(),
    swingPercent: optDbl(),
    bars: optInt(),
    targetDeck: optStr(),
    rightsStatus: optStr(),
    usesCopyrightedSamplesOrMelodies: optBool(),
    officialEndorsement: optBool(),
    egressPermitted: reqBool(),
    executionMode: reqChoice(["VALIDATE_ONLY", "VALIDATE_AND_EXECUTE"]),
    validationDigest: reqStr(),
    governanceStatus: reqChoice(["admitted", "passed", "recorded", "blocked"]),
    createdAt: reqTs(),
  },
});

export const actionRegisterStylePreset = defineCreateObjectAction({
  objectType: objStructuralStylePreset,
  apiName: "register-style-preset",
  displayName: "Register Structural Style Preset",
  description: "Registers an original, non-infringing procedural musical-structure preset (AWAI-5114 / JUN-1837).",
  status: "active",
  parameterConfiguration: {
    entityId: reqStr(),
    presetId: reqStr(),
    labelJa: reqStr(),
    labelEn: reqStr(),
    family: reqChoice(["acoustic-chamber", "club-house"]),
    timeSignature: reqChoice(["3/4", "4/4"]),
    bpmMin: reqDbl(),
    bpmMax: reqDbl(),
    defaultBpm: reqDbl(),
    swingPercent: reqDbl(),
    preferredCamelotKeys: reqStr(),
    rightsStatus: reqChoice(["original-structural-preset"]),
    usesCopyrightedSamplesOrMelodies: reqBool(),
    officialEndorsement: reqBool(),
    generationPromptTemplate: reqStr(),
    egressPermitted: reqBool(),
    executionMode: reqChoice(["VALIDATE_ONLY", "VALIDATE_AND_EXECUTE"]),
    validationDigest: reqStr(),
    governanceStatus: reqChoice(["admitted", "passed", "recorded", "blocked"]),
    createdAt: reqTs(),
  },
});

export const actionPlanDeckTransition = defineCreateObjectAction({
  objectType: objDeckTransitionPlan,
  apiName: "plan-deck-transition",
  displayName: "Plan Deck Transition",
  description: "Creates a bounded equal-power 2-deck DJ transition plan for a generation proposal.",
  status: "active",
  parameterConfiguration: {
    entityId: reqStr(),
    proposalId: reqStr(),
    playbackRate: reqDbl(),
    crossfadeSec: reqDbl(),
    crossfadeCurve: reqChoice(["equal-power"]),
    filterCutoffHz: reqDbl(),
    loopBars: reqInt(),
    epistemicStatus: reqChoice(["hypothesis"]),
    rawAudioBytesSent: reqInt(),
    egressPermitted: reqBool(),
    executionMode: reqChoice(["VALIDATE_ONLY", "VALIDATE_AND_EXECUTE"]),
    validationDigest: reqStr(),
    governanceStatus: reqChoice(["admitted", "passed", "recorded", "blocked"]),
    createdAt: reqTs(),
  },
});

// --- AWAI-5129: Full-Song Arranger, 5-Stem Live Mixer & Step Sequencer Ontology ---

export const objSongArrangement = defineObject({
  apiName: "SongArrangement",
  displayName: "Song Arrangement",
  pluralDisplayName: "Song Arrangements",
  description: "A multi-section procedural song arrangement binding scenes, tempo, key, swing, and 5-stem mix state (AWAI-5129 / JUN-1837).",
  primaryKeyPropertyApiName: "entityId",
  titlePropertyApiName: "entityId",
  implementsInterfaces: interfaceMapping,
  properties: {
    entityId: str(),
    workspaceSessionId: str(),
    arrangementName: str(),
    templateId: str(),
    bpm: dbl(),
    musicalKey: str(),
    swingPercent: dbl(),
    totalBars: int(),
    sceneCount: int(),
    seed: int(),
    rightsStatus: str(),
    usesCopyrightedSamplesOrMelodies: bool(),
    officialEndorsement: bool(),
    rawAudioBytesSent: int(),
    repositoryAnchorId: str(),
    canonicalTargetId: str(),
    ontologyVerificationState: str(),
    validationDigest: { type: "string" as const, sharedPropertyType: sptValidationDigest },
    executionMode: { type: "string" as const, sharedPropertyType: sptExecutionMode },
    egressPermitted: { type: "boolean" as const, sharedPropertyType: sptEgressPermitted },
    governanceStatus: { type: "string" as const, sharedPropertyType: sptGovernanceStatus },
    createdAt: ts(),
    updatedAt: ts(),
  },
});

export const objArrangementScene = defineObject({
  apiName: "ArrangementScene",
  displayName: "Arrangement Scene",
  pluralDisplayName: "Arrangement Scenes",
  description: "An ordered scene block within a SongArrangement supporting per-section preset blending (AWAI-5129).",
  primaryKeyPropertyApiName: "entityId",
  titlePropertyApiName: "entityId",
  implementsInterfaces: interfaceMapping,
  properties: {
    entityId: str(),
    arrangementId: str(),
    sceneOrder: int(),
    section: str(),
    bars: int(),
    presetId: str(),
    energy: dbl(),
    rightsStatus: str(),
    usesCopyrightedSamplesOrMelodies: bool(),
    officialEndorsement: bool(),
    rawAudioBytesSent: int(),
    repositoryAnchorId: str(),
    canonicalTargetId: str(),
    ontologyVerificationState: str(),
    validationDigest: { type: "string" as const, sharedPropertyType: sptValidationDigest },
    executionMode: { type: "string" as const, sharedPropertyType: sptExecutionMode },
    egressPermitted: { type: "boolean" as const, sharedPropertyType: sptEgressPermitted },
    governanceStatus: { type: "string" as const, sharedPropertyType: sptGovernanceStatus },
    createdAt: ts(),
    updatedAt: ts(),
  },
});

export const objStemMixState = defineObject({
  apiName: "StemMixState",
  displayName: "Stem Mix State",
  pluralDisplayName: "Stem Mix States",
  description: "Real-time 5-stem mixer state (kick, perc, bass, chords, lead) with gain, mute, and solo flags (AWAI-5129).",
  primaryKeyPropertyApiName: "entityId",
  titlePropertyApiName: "entityId",
  implementsInterfaces: interfaceMapping,
  properties: {
    entityId: str(),
    arrangementId: str(),
    stemId: str(),
    gain: dbl(),
    muted: bool(),
    solo: bool(),
    rawAudioBytesSent: int(),
    repositoryAnchorId: str(),
    canonicalTargetId: str(),
    ontologyVerificationState: str(),
    validationDigest: { type: "string" as const, sharedPropertyType: sptValidationDigest },
    executionMode: { type: "string" as const, sharedPropertyType: sptExecutionMode },
    egressPermitted: { type: "boolean" as const, sharedPropertyType: sptEgressPermitted },
    governanceStatus: { type: "string" as const, sharedPropertyType: sptGovernanceStatus },
    createdAt: ts(),
    updatedAt: ts(),
  },
});

export const objStepPatternOverride = defineObject({
  apiName: "StepPatternOverride",
  displayName: "Step Pattern Override",
  pluralDisplayName: "Step Pattern Overrides",
  description: "Interactive 12-step (3/4) or 16-step (4/4) drum sequencer pattern override bound to a SongArrangement (AWAI-5129).",
  primaryKeyPropertyApiName: "entityId",
  titlePropertyApiName: "entityId",
  implementsInterfaces: interfaceMapping,
  properties: {
    entityId: str(),
    arrangementId: str(),
    stepsPerBar: int(),
    patternJson: str(),
    activeStepCount: int(),
    rawAudioBytesSent: int(),
    repositoryAnchorId: str(),
    canonicalTargetId: str(),
    ontologyVerificationState: str(),
    validationDigest: { type: "string" as const, sharedPropertyType: sptValidationDigest },
    executionMode: { type: "string" as const, sharedPropertyType: sptExecutionMode },
    egressPermitted: { type: "boolean" as const, sharedPropertyType: sptEgressPermitted },
    governanceStatus: { type: "string" as const, sharedPropertyType: sptGovernanceStatus },
    createdAt: ts(),
    updatedAt: ts(),
  },
});

export const linkWorkspaceSessionSongArrangement = defineLink({
  apiName: "workspaceSessionSongArrangement",
  one: {
    object: objWorkspaceSession,
    metadata: {
      apiName: "songArrangements",
      displayName: "songArrangements",
      pluralDisplayName: "songArrangements",
      visibility: "NORMAL",
    },
  },
  toMany: {
    object: objSongArrangement,
    metadata: {
      apiName: "workspaceSession",
      displayName: "workspaceSession",
      pluralDisplayName: "workspaceSession",
      visibility: "NORMAL",
    },
  },
  manyForeignKeyProperty: "workspaceSessionId",
});

export const linkSongArrangementScene = defineLink({
  apiName: "songArrangementScene",
  one: {
    object: objSongArrangement,
    metadata: {
      apiName: "scenes",
      displayName: "scenes",
      pluralDisplayName: "scenes",
      visibility: "NORMAL",
    },
  },
  toMany: {
    object: objArrangementScene,
    metadata: {
      apiName: "songArrangement",
      displayName: "songArrangement",
      pluralDisplayName: "songArrangement",
      visibility: "NORMAL",
    },
  },
  manyForeignKeyProperty: "arrangementId",
});

export const linkSongArrangementStemMixState = defineLink({
  apiName: "songArrangementStemMixState",
  one: {
    object: objSongArrangement,
    metadata: {
      apiName: "stemMixStates",
      displayName: "stemMixStates",
      pluralDisplayName: "stemMixStates",
      visibility: "NORMAL",
    },
  },
  toMany: {
    object: objStemMixState,
    metadata: {
      apiName: "songArrangement",
      displayName: "songArrangement",
      pluralDisplayName: "songArrangement",
      visibility: "NORMAL",
    },
  },
  manyForeignKeyProperty: "arrangementId",
});

export const linkSongArrangementStepPatternOverride = defineLink({
  apiName: "songArrangementStepPatternOverride",
  one: {
    object: objSongArrangement,
    metadata: {
      apiName: "stepPatternOverrides",
      displayName: "stepPatternOverrides",
      pluralDisplayName: "stepPatternOverrides",
      visibility: "NORMAL",
    },
  },
  toMany: {
    object: objStepPatternOverride,
    metadata: {
      apiName: "songArrangement",
      displayName: "songArrangement",
      pluralDisplayName: "songArrangement",
      visibility: "NORMAL",
    },
  },
  manyForeignKeyProperty: "arrangementId",
});

export const actionCreateSongArrangement = defineCreateObjectAction({
  objectType: objSongArrangement,
  apiName: "create-song-arrangement",
  displayName: "Create Song Arrangement",
  description: "Creates a multi-section procedural SongArrangement enforcing JUN-1837 and zero raw audio egress.",
  status: "active",
  parameterConfiguration: {
    entityId: reqStr(),
    workspaceSessionId: reqStr(),
    arrangementName: reqStr(),
    templateId: optStr(),
    bpm: reqDbl(),
    musicalKey: reqStr(),
    swingPercent: reqDbl(),
    totalBars: reqInt(),
    sceneCount: reqInt(),
    seed: reqInt(),
    rightsStatus: reqChoice(["original-structural-preset"]),
    usesCopyrightedSamplesOrMelodies: reqBool(),
    officialEndorsement: reqBool(),
    rawAudioBytesSent: reqInt(),
    egressPermitted: reqBool(),
    executionMode: reqChoice(["VALIDATE_ONLY", "VALIDATE_AND_EXECUTE"]),
    validationDigest: reqStr(),
    governanceStatus: reqChoice(["admitted", "passed", "recorded", "blocked"]),
    createdAt: reqTs(),
  },
});

export const actionSaveArrangementScene = defineCreateObjectAction({
  objectType: objArrangementScene,
  apiName: "save-arrangement-scene",
  displayName: "Save Arrangement Scene",
  description: "Records a scene block belonging to a SongArrangement with section type, bar length, and preset ID.",
  status: "active",
  parameterConfiguration: {
    entityId: reqStr(),
    arrangementId: reqStr(),
    sceneOrder: reqInt(),
    section: reqChoice(["intro", "groove", "break", "build", "drop", "outro"]),
    bars: reqInt(),
    presetId: reqStr(),
    energy: reqDbl(),
    rightsStatus: reqChoice(["original-structural-preset"]),
    usesCopyrightedSamplesOrMelodies: reqBool(),
    officialEndorsement: reqBool(),
    rawAudioBytesSent: reqInt(),
    egressPermitted: reqBool(),
    executionMode: reqChoice(["VALIDATE_ONLY", "VALIDATE_AND_EXECUTE"]),
    validationDigest: reqStr(),
    governanceStatus: reqChoice(["admitted", "passed", "recorded", "blocked"]),
    createdAt: reqTs(),
  },
});

export const actionUpdateStemMixState = defineCreateObjectAction({
  objectType: objStemMixState,
  apiName: "update-stem-mix-state",
  displayName: "Update Stem Mix State",
  description: "Records a 5-stem live mixer snapshot (kick, perc, bass, chords, lead) with mute/solo/gain.",
  status: "active",
  parameterConfiguration: {
    entityId: reqStr(),
    arrangementId: reqStr(),
    stemId: reqChoice(["kick", "perc", "bass", "chords", "lead"]),
    gain: reqDbl(),
    muted: reqBool(),
    solo: reqBool(),
    rawAudioBytesSent: reqInt(),
    egressPermitted: reqBool(),
    executionMode: reqChoice(["VALIDATE_ONLY", "VALIDATE_AND_EXECUTE"]),
    validationDigest: reqStr(),
    governanceStatus: reqChoice(["admitted", "passed", "recorded", "blocked"]),
    createdAt: reqTs(),
  },
});

export const actionSaveStepPatternOverride = defineCreateObjectAction({
  objectType: objStepPatternOverride,
  apiName: "save-step-pattern-override",
  displayName: "Save Step Pattern Override",
  description: "Records a 12-step or 16-step drum sequencer override pattern for a SongArrangement.",
  status: "active",
  parameterConfiguration: {
    entityId: reqStr(),
    arrangementId: reqStr(),
    stepsPerBar: reqInt(),
    patternJson: reqStr(),
    activeStepCount: reqInt(),
    rawAudioBytesSent: reqInt(),
    egressPermitted: reqBool(),
    executionMode: reqChoice(["VALIDATE_ONLY", "VALIDATE_AND_EXECUTE"]),
    validationDigest: reqStr(),
    governanceStatus: reqChoice(["admitted", "passed", "recorded", "blocked"]),
    createdAt: reqTs(),
  },
});
