import type {
  ActionDefinition,
  ActionMetadata,
  ActionParam,
  ActionReturnTypeForOptions,
  ApplyActionOptions,
  ApplyBatchActionOptions,
} from '@osdk/client';
import { $osdkMetadata } from '../../OntologyMetadata.js';

export namespace proposeGeneration {
  // Represents the definition of the parameters for the action
  export type ParamsDefinition = {
    bars: {
      displayName: 'Bars';
      multiplicity: false;
      nullable: true;
      type: 'integer';
    };
    bpm: {
      displayName: 'Bpm';
      multiplicity: false;
      nullable: true;
      type: 'double';
    };
    canonicalTargetId: {
      displayName: 'CanonicalTargetId';
      multiplicity: false;
      nullable: true;
      type: 'string';
    };
    createdAt: {
      displayName: 'CreatedAt';
      multiplicity: false;
      nullable: false;
      type: 'timestamp';
    };
    durationSec: {
      displayName: 'DurationSec';
      multiplicity: false;
      nullable: false;
      type: 'integer';
    };
    egressMode: {
      displayName: 'EgressMode';
      multiplicity: false;
      nullable: false;
      type: 'string';
    };
    egressPermitted: {
      displayName: 'EgressPermitted';
      multiplicity: false;
      nullable: false;
      type: 'boolean';
    };
    energy: {
      displayName: 'Energy';
      multiplicity: false;
      nullable: false;
      type: 'double';
    };
    entityId: {
      displayName: 'EntityId';
      multiplicity: false;
      nullable: false;
      type: 'string';
    };
    epistemicStatus: {
      displayName: 'EpistemicStatus';
      multiplicity: false;
      nullable: false;
      type: 'string';
    };
    executionMode: {
      displayName: 'ExecutionMode';
      multiplicity: false;
      nullable: false;
      type: 'string';
    };
    featureSnapshotId: {
      displayName: 'FeatureSnapshotId';
      multiplicity: false;
      nullable: false;
      type: 'string';
    };
    governanceStatus: {
      displayName: 'GovernanceStatus';
      multiplicity: false;
      nullable: false;
      type: 'string';
    };
    model: {
      displayName: 'Model';
      multiplicity: false;
      nullable: false;
      type: 'string';
    };
    musicalKey: {
      displayName: 'MusicalKey';
      multiplicity: false;
      nullable: true;
      type: 'string';
    };
    officialEndorsement: {
      displayName: 'OfficialEndorsement';
      multiplicity: false;
      nullable: true;
      type: 'boolean';
    };
    ontologyVerificationState: {
      displayName: 'OntologyVerificationState';
      multiplicity: false;
      nullable: true;
      type: 'string';
    };
    rawAudioBytesSent: {
      displayName: 'RawAudioBytesSent';
      multiplicity: false;
      nullable: false;
      type: 'integer';
    };
    repositoryAnchorId: {
      displayName: 'RepositoryAnchorId';
      multiplicity: false;
      nullable: true;
      type: 'string';
    };
    rightsStatus: {
      displayName: 'RightsStatus';
      multiplicity: false;
      nullable: true;
      type: 'string';
    };
    section: {
      displayName: 'Section';
      multiplicity: false;
      nullable: true;
      type: 'string';
    };
    seed: {
      displayName: 'Seed';
      multiplicity: false;
      nullable: false;
      type: 'integer';
    };
    stylePresetId: {
      displayName: 'StylePresetId';
      multiplicity: false;
      nullable: true;
      type: 'string';
    };
    stylePrompt: {
      displayName: 'StylePrompt';
      multiplicity: false;
      nullable: false;
      type: 'string';
    };
    swingPercent: {
      displayName: 'SwingPercent';
      multiplicity: false;
      nullable: true;
      type: 'double';
    };
    targetDeck: {
      displayName: 'TargetDeck';
      multiplicity: false;
      nullable: true;
      type: 'string';
    };
    timeSignature: {
      displayName: 'TimeSignature';
      multiplicity: false;
      nullable: true;
      type: 'string';
    };
    updatedAt: {
      displayName: 'UpdatedAt';
      multiplicity: false;
      nullable: true;
      type: 'timestamp';
    };
    usesCopyrightedSamplesOrMelodies: {
      displayName: 'UsesCopyrightedSamplesOrMelodies';
      multiplicity: false;
      nullable: true;
      type: 'boolean';
    };
    validationDigest: {
      displayName: 'ValidationDigest';
      multiplicity: false;
      nullable: false;
      type: 'string';
    };
  };

  /**
   * Creates a deterministic, artist-free generation proposal bound to a local feature snapshot.
   */
  export interface Params {
    readonly bars?: ActionParam.PrimitiveType<'integer'> | null;

    readonly bpm?: ActionParam.PrimitiveType<'double'> | null;

    readonly canonicalTargetId?: ActionParam.PrimitiveType<'string'> | null;

    readonly createdAt: ActionParam.PrimitiveType<'timestamp'>;

    readonly durationSec: ActionParam.PrimitiveType<'integer'>;

    readonly egressMode: ActionParam.PrimitiveType<'string'>;

    readonly egressPermitted: ActionParam.PrimitiveType<'boolean'>;

    readonly energy: ActionParam.PrimitiveType<'double'>;

    readonly entityId: ActionParam.PrimitiveType<'string'>;

    readonly epistemicStatus: ActionParam.PrimitiveType<'string'>;

    readonly executionMode: ActionParam.PrimitiveType<'string'>;

    readonly featureSnapshotId: ActionParam.PrimitiveType<'string'>;

    readonly governanceStatus: ActionParam.PrimitiveType<'string'>;

    readonly model: ActionParam.PrimitiveType<'string'>;

    readonly musicalKey?: ActionParam.PrimitiveType<'string'> | null;

    readonly officialEndorsement?: ActionParam.PrimitiveType<'boolean'> | null;

    readonly ontologyVerificationState?: ActionParam.PrimitiveType<'string'> | null;

    readonly rawAudioBytesSent: ActionParam.PrimitiveType<'integer'>;

    readonly repositoryAnchorId?: ActionParam.PrimitiveType<'string'> | null;

    readonly rightsStatus?: ActionParam.PrimitiveType<'string'> | null;

    readonly section?: ActionParam.PrimitiveType<'string'> | null;

    readonly seed: ActionParam.PrimitiveType<'integer'>;

    readonly stylePresetId?: ActionParam.PrimitiveType<'string'> | null;

    readonly stylePrompt: ActionParam.PrimitiveType<'string'>;

    readonly swingPercent?: ActionParam.PrimitiveType<'double'> | null;

    readonly targetDeck?: ActionParam.PrimitiveType<'string'> | null;

    readonly timeSignature?: ActionParam.PrimitiveType<'string'> | null;

    readonly updatedAt?: ActionParam.PrimitiveType<'timestamp'> | null;

    readonly usesCopyrightedSamplesOrMelodies?: ActionParam.PrimitiveType<'boolean'> | null;

    readonly validationDigest: ActionParam.PrimitiveType<'string'>;
  }

  // Represents a fqn of the action
  export interface Signatures {
    /**
     * Creates a deterministic, artist-free generation proposal bound to a local feature snapshot.
     */
    applyAction<OP extends ApplyActionOptions>(
      args: proposeGeneration.Params,
      options?: OP,
    ): Promise<ActionReturnTypeForOptions<OP>>;

    batchApplyAction<OP extends ApplyBatchActionOptions>(
      args: ReadonlyArray<proposeGeneration.Params>,
      options?: OP,
    ): Promise<ActionReturnTypeForOptions<OP>>;
  }
}

/**
 * Creates a deterministic, artist-free generation proposal bound to a local feature snapshot.
 *
 * **Note on null values:** _For optional parameters, explicitly providing a null value instead of undefined
 * can change the behavior of the applied action. If prefills are configured, null prevents them
 * from being applied. If a parameter modifies an object's property, null will clear the data from
 * the object, whereas undefined would not modify that property._
 * @param {ActionParam.PrimitiveType<"integer">} [bars]
 * @param {ActionParam.PrimitiveType<"double">} [bpm]
 * @param {ActionParam.PrimitiveType<"string">} [canonicalTargetId]
 * @param {ActionParam.PrimitiveType<"timestamp">} createdAt
 * @param {ActionParam.PrimitiveType<"integer">} durationSec
 * @param {ActionParam.PrimitiveType<"string">} egressMode
 * @param {ActionParam.PrimitiveType<"boolean">} egressPermitted
 * @param {ActionParam.PrimitiveType<"double">} energy
 * @param {ActionParam.PrimitiveType<"string">} entityId
 * @param {ActionParam.PrimitiveType<"string">} epistemicStatus
 * @param {ActionParam.PrimitiveType<"string">} executionMode
 * @param {ActionParam.PrimitiveType<"string">} featureSnapshotId
 * @param {ActionParam.PrimitiveType<"string">} governanceStatus
 * @param {ActionParam.PrimitiveType<"string">} model
 * @param {ActionParam.PrimitiveType<"string">} [musicalKey]
 * @param {ActionParam.PrimitiveType<"boolean">} [officialEndorsement]
 * @param {ActionParam.PrimitiveType<"string">} [ontologyVerificationState]
 * @param {ActionParam.PrimitiveType<"integer">} rawAudioBytesSent
 * @param {ActionParam.PrimitiveType<"string">} [repositoryAnchorId]
 * @param {ActionParam.PrimitiveType<"string">} [rightsStatus]
 * @param {ActionParam.PrimitiveType<"string">} [section]
 * @param {ActionParam.PrimitiveType<"integer">} seed
 * @param {ActionParam.PrimitiveType<"string">} [stylePresetId]
 * @param {ActionParam.PrimitiveType<"string">} stylePrompt
 * @param {ActionParam.PrimitiveType<"double">} [swingPercent]
 * @param {ActionParam.PrimitiveType<"string">} [targetDeck]
 * @param {ActionParam.PrimitiveType<"string">} [timeSignature]
 * @param {ActionParam.PrimitiveType<"timestamp">} [updatedAt]
 * @param {ActionParam.PrimitiveType<"boolean">} [usesCopyrightedSamplesOrMelodies]
 * @param {ActionParam.PrimitiveType<"string">} validationDigest
 */
export interface proposeGeneration extends ActionDefinition<proposeGeneration.Signatures> {
  __DefinitionMetadata?: {
    apiName: 'proposeGeneration';
    description: 'Creates a deterministic, artist-free generation proposal bound to a local feature snapshot.';
    displayName: 'Propose Generation';
    modifiedEntities: {
      GenerationProposal: {
        created: true;
        modified: false;
      };
    };
    parameters: proposeGeneration.ParamsDefinition;
    rid: 'ri.action.propose-generation';
    status: 'ACTIVE';
    type: 'action';
    unsanitizedApiName: 'propose-generation';

    signatures: proposeGeneration.Signatures;
  };
  apiName: 'proposeGeneration';
  type: 'action';
  unsanitizedApiName: 'propose-generation';
  osdkMetadata: typeof $osdkMetadata;
}

export const proposeGeneration: proposeGeneration = {
  apiName: 'proposeGeneration',
  type: 'action',
  unsanitizedApiName: 'propose-generation',
  osdkMetadata: $osdkMetadata,
};
