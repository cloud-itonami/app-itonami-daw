import {
  defineCreateObjectAction,
  defineInterface,
  defineLink,
  defineObject,
  defineSharedPropertyType,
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

export const sptValidationDigest = defineSharedPropertyType({
  apiName: "validationDigest",
  displayName: "Validation Digest",
  type: "string",
  description: "SHA-256 digest binding VALIDATE_ONLY admission to VALIDATE_AND_EXECUTE.",
});
export const sptExecutionMode = defineSharedPropertyType({
  apiName: "executionMode",
  displayName: "Execution Mode",
  type: "string",
  description: "Palantir OSDK governed execution mode.",
});
export const sptEgressPermitted = defineSharedPropertyType({
  apiName: "egressPermitted",
  displayName: "Egress Permitted",
  type: "boolean",
  description: "Green-Cross ADR-2608130100 egress posture (false by default).",
});
export const sptGovernanceStatus = defineSharedPropertyType({
  apiName: "governanceStatus",
  displayName: "Governance Status",
  type: "string",
  description: "Fail-closed OSDK governance state.",
});

export const domainGovernedArtifact = defineInterface({
  apiName: "DomainGovernedArtifact",
  displayName: "DomainGovernedArtifact",
  description: "Common governed interface for cloud-itonami/app-itonami-daw under ADR-2608130100 and ADR-0093.",
  properties: {
    validationDigest: sptValidationDigest,
    executionMode: sptExecutionMode,
    egressPermitted: sptEgressPermitted,
    governanceStatus: sptGovernanceStatus,
  },
});

const interfaceMapping = [
  {
    implements: domainGovernedArtifact,
    propertyMapping: [
      { interfaceProperty: "validationDigest", mapsTo: "validationDigest" },
      { interfaceProperty: "executionMode", mapsTo: "executionMode" },
      { interfaceProperty: "egressPermitted", mapsTo: "egressPermitted" },
      { interfaceProperty: "governanceStatus", mapsTo: "governanceStatus" },
    ],
  },
];

export const objAudioObjectBed = defineObject({
  apiName: "AudioObjectBed",
  displayName: "Audio Object Bed",
  pluralDisplayName: "Audio Object Beds",
  description: "A spatial audio bed configuration (stereo, 5.1, or 7.1.4) with normalized coordinates and ADM metadata per ITU-R BS.2076-3.",
  primaryKeyPropertyApiName: "bedId",
  titlePropertyApiName: "bedId",
  implementsInterfaces: interfaceMapping,
  properties: {
    bedId: str(),
    bedFormat: str(),
    normalizedCoordinates: str(),
    admMetadata: str(),
    sessionId: str(),
    validationDigest: str(),
    executionMode: str(),
    egressPermitted: bool(),
    governanceStatus: str(),
    createdAt: ts(),
    updatedAt: ts(),
  },
});

export const objPublisherTrustRecord = defineObject({
  apiName: "PublisherTrustRecord",
  displayName: "Publisher Trust Record",
  pluralDisplayName: "Publisher Trust Records",
  description: "A trust record for a distributed publisher including signing-key fingerprint, revocation list state, and rotation history.",
  primaryKeyPropertyApiName: "publisherId",
  titlePropertyApiName: "publisherId",
  implementsInterfaces: interfaceMapping,
  properties: {
    publisherId: str(),
    signingKeyFingerprint: str(),
    revocationListVersion: int(),
    issuedAt: ts(),
    nextUpdateAt: ts(),
    trustEnabled: bool(),
    lastRotationAt: ts(),
    packageId: str(),
    rotationId: str(),
    validationDigest: str(),
    executionMode: str(),
    egressPermitted: bool(),
    governanceStatus: str(),
    createdAt: ts(),
    updatedAt: ts(),
  },
});

export const objPluginPackage = defineObject({
  apiName: "PluginPackage",
  displayName: "Plugin Package",
  pluralDisplayName: "Plugin Packages",
  description: "A signed plugin package with publisher provenance, signature verification status, and installation state.",
  primaryKeyPropertyApiName: "packageId",
  titlePropertyApiName: "packageId",
  implementsInterfaces: interfaceMapping,
  properties: {
    packageId: str(),
    packageName: str(),
    signatureVerified: bool(),
    installedAt: ts(),
    version: str(),
    bedId: str(),
    validationDigest: str(),
    executionMode: str(),
    egressPermitted: bool(),
    governanceStatus: str(),
    createdAt: ts(),
    updatedAt: ts(),
  },
});

export const objWorkspaceSession = defineObject({
  apiName: "WorkspaceSession",
  displayName: "Workspace Session",
  pluralDisplayName: "Workspace Sessions",
  description: "A single-screen workspace session tracking media/render state, active route, and theme configuration.",
  primaryKeyPropertyApiName: "sessionId",
  titlePropertyApiName: "sessionId",
  implementsInterfaces: interfaceMapping,
  properties: {
    sessionId: str(),
    activeRoute: str(),
    themeId: str(),
    mediaState: str(),
    openedAt: ts(),
    sourceId: str(),
    validationDigest: str(),
    executionMode: str(),
    egressPermitted: bool(),
    governanceStatus: str(),
    createdAt: ts(),
    updatedAt: ts(),
  },
});

export const objAssetSource = defineObject({
  apiName: "AssetSource",
  displayName: "Asset Source",
  pluralDisplayName: "Asset Sources",
  description: "A registered asset source providing media files or resources to the workspace.",
  primaryKeyPropertyApiName: "sourceId",
  titlePropertyApiName: "sourceId",
  implementsInterfaces: interfaceMapping,
  properties: {
    sourceId: str(),
    sourceUrl: str(),
    sourceType: str(),
    registeredAt: ts(),
    validationDigest: str(),
    executionMode: str(),
    egressPermitted: bool(),
    governanceStatus: str(),
    createdAt: ts(),
    updatedAt: ts(),
  },
});

export const objKeyRotationRecord = defineObject({
  apiName: "KeyRotationRecord",
  displayName: "Key Rotation Record",
  pluralDisplayName: "Key Rotation Records",
  description: "A record of a compare-and-swap key rotation event for a trusted publisher, retaining retired fingerprints.",
  primaryKeyPropertyApiName: "rotationId",
  titlePropertyApiName: "rotationId",
  implementsInterfaces: interfaceMapping,
  properties: {
    rotationId: str(),
    previousFingerprint: str(),
    newFingerprint: str(),
    rotatedAt: ts(),
    validationDigest: str(),
    executionMode: str(),
    egressPermitted: bool(),
    governanceStatus: str(),
    createdAt: ts(),
    updatedAt: ts(),
  },
});

export const linkBedBelongsToSession = defineLink({
  apiName: "bedBelongsToSession",
  one: {
    object: objWorkspaceSession,
    metadata: {
      apiName: "activeBeds",
      displayName: "activeBeds",
      pluralDisplayName: "activeBeds",
      visibility: "NORMAL",
    },
  },
  toMany: {
    object: objAudioObjectBed,
    metadata: {
      apiName: "session",
      displayName: "session",
      pluralDisplayName: "session",
      visibility: "NORMAL",
    },
  },
  manyForeignKeyProperty: "sessionId",
});

export const linkPluginSignedByPublisher = defineLink({
  apiName: "pluginSignedByPublisher",
  one: {
    object: objPluginPackage,
    metadata: {
      apiName: "signedPackages",
      displayName: "signedPackages",
      pluralDisplayName: "signedPackages",
      visibility: "NORMAL",
    },
  },
  toMany: {
    object: objPublisherTrustRecord,
    metadata: {
      apiName: "signingPublisher",
      displayName: "signingPublisher",
      pluralDisplayName: "signingPublisher",
      visibility: "NORMAL",
    },
  },
  manyForeignKeyProperty: "packageId",
});

export const linkSourceFeedsSession = defineLink({
  apiName: "sourceFeedsSession",
  one: {
    object: objAssetSource,
    metadata: {
      apiName: "activeSources",
      displayName: "activeSources",
      pluralDisplayName: "activeSources",
      visibility: "NORMAL",
    },
  },
  toMany: {
    object: objWorkspaceSession,
    metadata: {
      apiName: "session",
      displayName: "session",
      pluralDisplayName: "session",
      visibility: "NORMAL",
    },
  },
  manyForeignKeyProperty: "sourceId",
});

export const linkRotationOfPublisher = defineLink({
  apiName: "rotationOfPublisher",
  one: {
    object: objKeyRotationRecord,
    metadata: {
      apiName: "rotationHistory",
      displayName: "rotationHistory",
      pluralDisplayName: "rotationHistory",
      visibility: "NORMAL",
    },
  },
  toMany: {
    object: objPublisherTrustRecord,
    metadata: {
      apiName: "publisher",
      displayName: "publisher",
      pluralDisplayName: "publisher",
      visibility: "NORMAL",
    },
  },
  manyForeignKeyProperty: "rotationId",
});

export const linkBedContainsPlugin = defineLink({
  apiName: "bedContainsPlugin",
  one: {
    object: objAudioObjectBed,
    metadata: {
      apiName: "renderingPlugins",
      displayName: "renderingPlugins",
      pluralDisplayName: "renderingPlugins",
      visibility: "NORMAL",
    },
  },
  toMany: {
    object: objPluginPackage,
    metadata: {
      apiName: "bed",
      displayName: "bed",
      pluralDisplayName: "bed",
      visibility: "NORMAL",
    },
  },
  manyForeignKeyProperty: "bedId",
});

export const actionValidateBedCoordinates = defineCreateObjectAction({
  objectType: objAudioObjectBed,
  apiName: "validate-bed-coordinates",
  displayName: "Validate Bed Coordinates",
  description: "Validates normalized audio-object coordinates against the bed format and emits ADM metadata per ITU-R BS.2076-3.",
  status: "active",
  parameterConfiguration: {
    bedId: reqStr(),
    bedFormat: reqStr(),
    normalizedCoordinates: reqStr(),
    admMetadata: reqStr(),
    egressPermitted: reqBool(),
    executionMode: reqChoice(["VALIDATE_ONLY", "VALIDATE_AND_EXECUTE"]),
    validationDigest: reqStr(),
    governanceStatus: reqChoice(["admitted", "passed", "recorded", "blocked"]),
    createdAt: reqTs(),
  },
});

export const actionRotateSigningKey = defineCreateObjectAction({
  objectType: objPublisherTrustRecord,
  apiName: "rotate-signing-key",
  displayName: "Rotate Signing Key",
  description: "Performs a compare-and-swap key rotation: the currently trusted fingerprint must match before replacement, and every retired fingerprint is retained.",
  status: "active",
  parameterConfiguration: {
    publisherId: reqStr(),
    signingKeyFingerprint: reqStr(),
    revocationListVersion: reqInt(),
    issuedAt: reqTs(),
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
  description: "Removes trust and disables all plugins associated with the publisher when a current revocation list match is detected.",
  status: "active",
  parameterConfiguration: {
    publisherId: reqStr(),
    signingKeyFingerprint: reqStr(),
    revocationListVersion: reqInt(),
    issuedAt: reqTs(),
    egressPermitted: reqBool(),
    executionMode: reqChoice(["VALIDATE_ONLY", "VALIDATE_AND_EXECUTE"]),
    validationDigest: reqStr(),
    governanceStatus: reqChoice(["admitted", "passed", "recorded", "blocked"]),
    createdAt: reqTs(),
  },
});

export const actionInstallPluginPackage = defineCreateObjectAction({
  objectType: objPluginPackage,
  apiName: "install-plugin-package",
  displayName: "Install Plugin Package",
  description: "Verifies the package signature against the trust store and installs the plugin if verification passes.",
  status: "active",
  parameterConfiguration: {
    packageId: reqStr(),
    packageName: reqStr(),
    signatureVerified: reqBool(),
    installedAt: reqTs(),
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
  description: "Creates a new single-screen workspace session with independent media/render state and applies the selected theme.",
  status: "active",
  parameterConfiguration: {
    sessionId: reqStr(),
    activeRoute: reqStr(),
    themeId: reqStr(),
    mediaState: reqStr(),
    egressPermitted: reqBool(),
    executionMode: reqChoice(["VALIDATE_ONLY", "VALIDATE_AND_EXECUTE"]),
    validationDigest: reqStr(),
    governanceStatus: reqChoice(["admitted", "passed", "recorded", "blocked"]),
    createdAt: reqTs(),
  },
});
