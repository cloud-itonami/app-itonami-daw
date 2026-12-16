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
