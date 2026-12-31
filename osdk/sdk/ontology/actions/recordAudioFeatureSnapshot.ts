import type {
  ActionDefinition,
  ActionMetadata,
  ActionParam,
  ActionReturnTypeForOptions,
  ApplyActionOptions,
  ApplyBatchActionOptions,
} from '@osdk/client';
import { $osdkMetadata } from '../../OntologyMetadata.js';

export namespace recordAudioFeatureSnapshot {
  // Represents the definition of the parameters for the action
  export type ParamsDefinition = {
    bandHighRatio: {
      displayName: 'BandHighRatio';
      multiplicity: false;
      nullable: true;
      type: 'double';
    };
    bandLowRatio: {
      displayName: 'BandLowRatio';
      multiplicity: false;
      nullable: true;
      type: 'double';
    };
    bandMidRatio: {
      displayName: 'BandMidRatio';
      multiplicity: false;
      nullable: true;
      type: 'double';
    };
    bpmConfidence: {
      displayName: 'BpmConfidence';
      multiplicity: false;
      nullable: true;
      type: 'double';
    };
    bpmStatus: {
      displayName: 'BpmStatus';
      multiplicity: false;
      nullable: false;
      type: 'string';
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
    egressPermitted: {
      displayName: 'EgressPermitted';
      multiplicity: false;
      nullable: false;
      type: 'boolean';
    };
    entityId: {
      displayName: 'EntityId';
      multiplicity: false;
      nullable: false;
      type: 'string';
    };
    estimatedBpm: {
      displayName: 'EstimatedBpm';
      multiplicity: false;
      nullable: true;
      type: 'double';
    };
    estimatedKey: {
      displayName: 'EstimatedKey';
      multiplicity: false;
      nullable: true;
      type: 'string';
    };
    executionMode: {
      displayName: 'ExecutionMode';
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
    keyConfidence: {
      displayName: 'KeyConfidence';
      multiplicity: false;
      nullable: true;
      type: 'double';
    };
    keyStatus: {
      displayName: 'KeyStatus';
      multiplicity: false;
      nullable: false;
      type: 'string';
    };
    listeningSessionId: {
      displayName: 'ListeningSessionId';
      multiplicity: false;
      nullable: false;
      type: 'string';
    };
    observedAt: {
      displayName: 'ObservedAt';
      multiplicity: false;
      nullable: false;
      type: 'timestamp';
    };
    onsetDensity: {
      displayName: 'OnsetDensity';
      multiplicity: false;
      nullable: true;
      type: 'double';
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
    rmsDbfs: {
      displayName: 'RmsDbfs';
      multiplicity: false;
      nullable: false;
      type: 'double';
    };
    rmsLinear: {
      displayName: 'RmsLinear';
      multiplicity: false;
      nullable: false;
      type: 'double';
    };
    spectralCentroidHz: {
      displayName: 'SpectralCentroidHz';
      multiplicity: false;
      nullable: false;
      type: 'double';
    };
    updatedAt: {
      displayName: 'UpdatedAt';
      multiplicity: false;
      nullable: true;
      type: 'timestamp';
    };
    validationDigest: {
      displayName: 'ValidationDigest';
      multiplicity: false;
      nullable: false;
      type: 'string';
    };
  };

  /**
   * Records derived local acoustic features without storing or sending raw audio bytes.
   */
  export interface Params {
    readonly bandHighRatio?: ActionParam.PrimitiveType<'double'> | null;

    readonly bandLowRatio?: ActionParam.PrimitiveType<'double'> | null;

    readonly bandMidRatio?: ActionParam.PrimitiveType<'double'> | null;

    readonly bpmConfidence?: ActionParam.PrimitiveType<'double'> | null;

    readonly bpmStatus: ActionParam.PrimitiveType<'string'>;

    readonly canonicalTargetId?: ActionParam.PrimitiveType<'string'> | null;

    readonly createdAt: ActionParam.PrimitiveType<'timestamp'>;

    readonly egressPermitted: ActionParam.PrimitiveType<'boolean'>;

    readonly entityId: ActionParam.PrimitiveType<'string'>;

    readonly estimatedBpm?: ActionParam.PrimitiveType<'double'> | null;

    readonly estimatedKey?: ActionParam.PrimitiveType<'string'> | null;

    readonly executionMode: ActionParam.PrimitiveType<'string'>;

    readonly governanceStatus: ActionParam.PrimitiveType<'string'>;

    readonly keyConfidence?: ActionParam.PrimitiveType<'double'> | null;

    readonly keyStatus: ActionParam.PrimitiveType<'string'>;

    readonly listeningSessionId: ActionParam.PrimitiveType<'string'>;

    readonly observedAt: ActionParam.PrimitiveType<'timestamp'>;

    readonly onsetDensity?: ActionParam.PrimitiveType<'double'> | null;

    readonly ontologyVerificationState?: ActionParam.PrimitiveType<'string'> | null;

    readonly rawAudioBytesSent: ActionParam.PrimitiveType<'integer'>;

    readonly repositoryAnchorId?: ActionParam.PrimitiveType<'string'> | null;

    readonly rmsDbfs: ActionParam.PrimitiveType<'double'>;

    readonly rmsLinear: ActionParam.PrimitiveType<'double'>;

    readonly spectralCentroidHz: ActionParam.PrimitiveType<'double'>;

    readonly updatedAt?: ActionParam.PrimitiveType<'timestamp'> | null;

    readonly validationDigest: ActionParam.PrimitiveType<'string'>;
  }

  // Represents a fqn of the action
  export interface Signatures {
    /**
     * Records derived local acoustic features without storing or sending raw audio bytes.
     */
    applyAction<OP extends ApplyActionOptions>(
      args: recordAudioFeatureSnapshot.Params,
      options?: OP,
    ): Promise<ActionReturnTypeForOptions<OP>>;

    batchApplyAction<OP extends ApplyBatchActionOptions>(
      args: ReadonlyArray<recordAudioFeatureSnapshot.Params>,
      options?: OP,
    ): Promise<ActionReturnTypeForOptions<OP>>;
  }
}

/**
 * Records derived local acoustic features without storing or sending raw audio bytes.
 *
 * **Note on null values:** _For optional parameters, explicitly providing a null value instead of undefined
 * can change the behavior of the applied action. If prefills are configured, null prevents them
 * from being applied. If a parameter modifies an object's property, null will clear the data from
 * the object, whereas undefined would not modify that property._
 * @param {ActionParam.PrimitiveType<"double">} [bandHighRatio]
 * @param {ActionParam.PrimitiveType<"double">} [bandLowRatio]
 * @param {ActionParam.PrimitiveType<"double">} [bandMidRatio]
 * @param {ActionParam.PrimitiveType<"double">} [bpmConfidence]
 * @param {ActionParam.PrimitiveType<"string">} bpmStatus
 * @param {ActionParam.PrimitiveType<"string">} [canonicalTargetId]
 * @param {ActionParam.PrimitiveType<"timestamp">} createdAt
 * @param {ActionParam.PrimitiveType<"boolean">} egressPermitted
 * @param {ActionParam.PrimitiveType<"string">} entityId
 * @param {ActionParam.PrimitiveType<"double">} [estimatedBpm]
 * @param {ActionParam.PrimitiveType<"string">} [estimatedKey]
 * @param {ActionParam.PrimitiveType<"string">} executionMode
 * @param {ActionParam.PrimitiveType<"string">} governanceStatus
 * @param {ActionParam.PrimitiveType<"double">} [keyConfidence]
 * @param {ActionParam.PrimitiveType<"string">} keyStatus
 * @param {ActionParam.PrimitiveType<"string">} listeningSessionId
 * @param {ActionParam.PrimitiveType<"timestamp">} observedAt
 * @param {ActionParam.PrimitiveType<"double">} [onsetDensity]
 * @param {ActionParam.PrimitiveType<"string">} [ontologyVerificationState]
 * @param {ActionParam.PrimitiveType<"integer">} rawAudioBytesSent
 * @param {ActionParam.PrimitiveType<"string">} [repositoryAnchorId]
 * @param {ActionParam.PrimitiveType<"double">} rmsDbfs
 * @param {ActionParam.PrimitiveType<"double">} rmsLinear
 * @param {ActionParam.PrimitiveType<"double">} spectralCentroidHz
 * @param {ActionParam.PrimitiveType<"timestamp">} [updatedAt]
 * @param {ActionParam.PrimitiveType<"string">} validationDigest
 */
export interface recordAudioFeatureSnapshot extends ActionDefinition<recordAudioFeatureSnapshot.Signatures> {
  __DefinitionMetadata?: {
    apiName: 'recordAudioFeatureSnapshot';
    description: 'Records derived local acoustic features without storing or sending raw audio bytes.';
    displayName: 'Record Audio Feature Snapshot';
    modifiedEntities: {
      AudioFeatureSnapshot: {
        created: true;
        modified: false;
      };
    };
    parameters: recordAudioFeatureSnapshot.ParamsDefinition;
    rid: 'ri.action.record-audio-feature-snapshot';
    status: 'ACTIVE';
    type: 'action';
    unsanitizedApiName: 'record-audio-feature-snapshot';

    signatures: recordAudioFeatureSnapshot.Signatures;
  };
  apiName: 'recordAudioFeatureSnapshot';
  type: 'action';
  unsanitizedApiName: 'record-audio-feature-snapshot';
  osdkMetadata: typeof $osdkMetadata;
}

export const recordAudioFeatureSnapshot: recordAudioFeatureSnapshot = {
  apiName: 'recordAudioFeatureSnapshot',
  type: 'action',
  unsanitizedApiName: 'record-audio-feature-snapshot',
  osdkMetadata: $osdkMetadata,
};
