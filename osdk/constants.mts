export const REPO_FULL_NAME = "cloud-itonami/app-itonami-daw" as const;
export const ONTOLOGY_RID = "ri.ontology.main.ontology.cloud-itonami-app-itonami-daw-v1" as const;
export const ONTOLOGY_NAMESPACE = "cloud.itonami.kamidawontology" as const;
export const ONTOLOGY_API_NAME = "cloudItonamiAppItonamiDaw" as const;
export const ONTOLOGY_DISPLAY_NAME = "KAMI DAW Ontology" as const;
export const ONTOLOGY_SUMMARY = "Governed ontology for the KAMI digital audio workstation covering plugin packages, audio-object beds, publisher trust, key rotation, and workspace sessions." as const;
export const INTERFACE_API_NAME = "gov.DomainGovernedArtifact" as const;
export const CROSS_ONTOLOGY_MODE = true as const;
export const ONTOLOGY_VERIFICATION_STATE = "hypothesis" as const;
export const CANONICAL_PARENT_OBJECT = "oac.SekaiShushuDomain" as const;
export const CANONICAL_PARENT_INTERFACE = "gov.DomainGovernedArtifact" as const;
export const IMPORTED_ONTOLOGY_REFS = ["west-manifest.governance-core (gov.DomainGovernedArtifact, gov.RepositoryAnchor)","itonami.oac.keisan.shushu (oac.SekaiShushuDomain)"] as const;
export const CROSS_ONTOLOGY_LINKS = [
  {
    "apiName": "kamiDawOntologyToRepositoryAnchor",
    "fromObject": "PluginPackage",
    "targetObject": "gov.RepositoryAnchor",
    "targetOntology": "west-manifest.governance-core",
    "foreignKey": "repositoryAnchorId"
  },
  {
    "apiName": "kamiDawOntologyToCanonicalParent",
    "fromObject": "PluginPackage",
    "targetObject": "oac.SekaiShushuDomain",
    "targetOntology": "itonami.oac.keisan.shushu",
    "foreignKey": "canonicalTargetId"
  }
] as const;
export const MD_DOCS_INDEXED = 1 as const;
export const SDK_PACKAGE_NAME = "@itonami/kami-daw-ontology-osdk/1" as const;
export const GREEN_CROSS_ADR = "ADR-2608130100" as const;
export const CREDENTIAL_CARDS_ADR = "ADR-0093" as const;
export const RESERVED_YATAVERSE_PORT = 8788 as const;

export const EXECUTION_MODES = ["VALIDATE_ONLY", "VALIDATE_AND_EXECUTE"] as const;
export type ExecutionMode = (typeof EXECUTION_MODES)[number];

export const GOVERNANCE_STATUSES = ["admitted", "passed", "recorded", "blocked"] as const;
export type GovernanceStatus = (typeof GOVERNANCE_STATUSES)[number];

export const OBJECT_TYPE_PRIMARY_KEYS = {
  "PluginPackage": "entityId",
  "AudioObjectBed": "entityId",
  "PublisherTrustRecord": "entityId",
  "KeyRotationRecord": "entityId",
  "WorkspaceSession": "entityId",
  "AssetSource": "entityId",
  "ListeningSession": "entityId",
  "AudioFeatureSnapshot": "entityId",
  "GenerationProposal": "entityId",
  "DeckTransitionPlan": "entityId",
  "StructuralStylePreset": "entityId",
  "SongArrangement": "entityId",
  "ArrangementScene": "entityId",
  "StemMixState": "entityId",
  "StepPatternOverride": "entityId"
} as const;
export const ACTION_BINDINGS = {
  "install-plugin-package": {
    "objectType": "PluginPackage",
    "primaryKey": "entityId"
  },
  "open-workspace-session": {
    "objectType": "WorkspaceSession",
    "primaryKey": "entityId"
  },
  "revoke-publisher-trust": {
    "objectType": "PublisherTrustRecord",
    "primaryKey": "entityId"
  },
  "rotate-signing-key": {
    "objectType": "KeyRotationRecord",
    "primaryKey": "entityId"
  },
  "validate-bed-coordinates": {
    "objectType": "AudioObjectBed",
    "primaryKey": "entityId"
  },
  "ingest-asset-source": {
    "objectType": "AssetSource",
    "primaryKey": "entityId"
  },
  "start-listening-session": {
    "objectType": "ListeningSession",
    "primaryKey": "entityId"
  },
  "record-audio-feature-snapshot": {
    "objectType": "AudioFeatureSnapshot",
    "primaryKey": "entityId"
  },
  "propose-generation": {
    "objectType": "GenerationProposal",
    "primaryKey": "entityId"
  },
  "plan-deck-transition": {
    "objectType": "DeckTransitionPlan",
    "primaryKey": "entityId"
  },
  "register-style-preset": {
    "objectType": "StructuralStylePreset",
    "primaryKey": "entityId"
  },
  "create-song-arrangement": {
    "objectType": "SongArrangement",
    "primaryKey": "entityId"
  },
  "save-arrangement-scene": {
    "objectType": "ArrangementScene",
    "primaryKey": "entityId"
  },
  "update-stem-mix-state": {
    "objectType": "StemMixState",
    "primaryKey": "entityId"
  },
  "save-step-pattern-override": {
    "objectType": "StepPatternOverride",
    "primaryKey": "entityId"
  }
} as const;
export type ActionApiName = keyof typeof ACTION_BINDINGS;
