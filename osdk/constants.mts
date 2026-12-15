export const REPO_FULL_NAME = "cloud-itonami/app-itonami-daw" as const;
export const ONTOLOGY_RID = "ri.ontology.main.ontology.cloud-itonami-app-itonami-daw-v1" as const;
export const ONTOLOGY_NAMESPACE = "cloud.itonami.kamidawaudioworkstation" as const;
export const ONTOLOGY_API_NAME = "cloudItonamiAppItonamiDaw" as const;
export const ONTOLOGY_DISPLAY_NAME = "KAMI DAW Audio Workstation Ontology" as const;
export const ONTOLOGY_SUMMARY = "Ontology for the KAMI digital audio workstation covering audio-object beds, publisher trust management, plugin packages, and workspace rendering state." as const;
export const INTERFACE_API_NAME = "DomainGovernedArtifact" as const;
export const SDK_PACKAGE_NAME = "@itonami/kami-daw-audio-workstation-osdk/1" as const;
export const GREEN_CROSS_ADR = "ADR-2608130100" as const;
export const CREDENTIAL_CARDS_ADR = "ADR-0093" as const;
export const RESERVED_YATAVERSE_PORT = 8788 as const;

export const EXECUTION_MODES = ["VALIDATE_ONLY", "VALIDATE_AND_EXECUTE"] as const;
export type ExecutionMode = (typeof EXECUTION_MODES)[number];

export const GOVERNANCE_STATUSES = ["admitted", "passed", "recorded", "blocked"] as const;
export type GovernanceStatus = (typeof GOVERNANCE_STATUSES)[number];

export const OBJECT_TYPE_PRIMARY_KEYS = {
  "AudioObjectBed": "bedId",
  "PublisherTrustRecord": "publisherId",
  "PluginPackage": "packageId",
  "WorkspaceSession": "sessionId",
  "AssetSource": "sourceId",
  "KeyRotationRecord": "rotationId"
} as const;
export const ACTION_BINDINGS = {
  "validate-bed-coordinates": {
    "objectType": "AudioObjectBed",
    "primaryKey": "bedId"
  },
  "rotate-signing-key": {
    "objectType": "PublisherTrustRecord",
    "primaryKey": "publisherId"
  },
  "revoke-publisher-trust": {
    "objectType": "PublisherTrustRecord",
    "primaryKey": "publisherId"
  },
  "install-plugin-package": {
    "objectType": "PluginPackage",
    "primaryKey": "packageId"
  },
  "open-workspace-session": {
    "objectType": "WorkspaceSession",
    "primaryKey": "sessionId"
  }
} as const;
export type ActionApiName = keyof typeof ACTION_BINDINGS;
