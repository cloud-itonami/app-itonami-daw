import type {
  ActionDefinition,
  ActionMetadata,
  ActionParam,
  ActionReturnTypeForOptions,
  ApplyActionOptions,
  ApplyBatchActionOptions,
} from '@osdk/client';
import { $osdkMetadata } from '../../OntologyMetadata.js';

export namespace updateStemMixState {
  // Represents the definition of the parameters for the action
  export type ParamsDefinition = {
    arrangementId: {
      displayName: 'ArrangementId';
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
    executionMode: {
      displayName: 'ExecutionMode';
      multiplicity: false;
      nullable: false;
      type: 'string';
    };
    gain: {
      displayName: 'Gain';
      multiplicity: false;
      nullable: false;
      type: 'double';
    };
    governanceStatus: {
      displayName: 'GovernanceStatus';
      multiplicity: false;
      nullable: false;
      type: 'string';
    };
    muted: {
      displayName: 'Muted';
      multiplicity: false;
      nullable: false;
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
    solo: {
      displayName: 'Solo';
      multiplicity: false;
      nullable: false;
      type: 'boolean';
    };
    stemId: {
      displayName: 'StemId';
      multiplicity: false;
      nullable: false;
      type: 'string';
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
   * Records a 5-stem live mixer snapshot (kick, perc, bass, chords, lead) with mute/solo/gain.
   */
  export interface Params {
    readonly arrangementId: ActionParam.PrimitiveType<'string'>;

    readonly canonicalTargetId?: ActionParam.PrimitiveType<'string'> | null;

    readonly createdAt: ActionParam.PrimitiveType<'timestamp'>;

    readonly egressPermitted: ActionParam.PrimitiveType<'boolean'>;

    readonly entityId: ActionParam.PrimitiveType<'string'>;

    readonly executionMode: ActionParam.PrimitiveType<'string'>;

    readonly gain: ActionParam.PrimitiveType<'double'>;

    readonly governanceStatus: ActionParam.PrimitiveType<'string'>;

    readonly muted: ActionParam.PrimitiveType<'boolean'>;

    readonly ontologyVerificationState?: ActionParam.PrimitiveType<'string'> | null;

    readonly rawAudioBytesSent: ActionParam.PrimitiveType<'integer'>;

    readonly repositoryAnchorId?: ActionParam.PrimitiveType<'string'> | null;

    readonly solo: ActionParam.PrimitiveType<'boolean'>;

    readonly stemId: ActionParam.PrimitiveType<'string'>;

    readonly updatedAt?: ActionParam.PrimitiveType<'timestamp'> | null;

    readonly validationDigest: ActionParam.PrimitiveType<'string'>;
  }

  // Represents a fqn of the action
  export interface Signatures {
    /**
     * Records a 5-stem live mixer snapshot (kick, perc, bass, chords, lead) with mute/solo/gain.
     */
    applyAction<OP extends ApplyActionOptions>(
      args: updateStemMixState.Params,
      options?: OP,
    ): Promise<ActionReturnTypeForOptions<OP>>;

    batchApplyAction<OP extends ApplyBatchActionOptions>(
      args: ReadonlyArray<updateStemMixState.Params>,
      options?: OP,
    ): Promise<ActionReturnTypeForOptions<OP>>;
  }
}

/**
 * Records a 5-stem live mixer snapshot (kick, perc, bass, chords, lead) with mute/solo/gain.
 *
 * **Note on null values:** _For optional parameters, explicitly providing a null value instead of undefined
 * can change the behavior of the applied action. If prefills are configured, null prevents them
 * from being applied. If a parameter modifies an object's property, null will clear the data from
 * the object, whereas undefined would not modify that property._
 * @param {ActionParam.PrimitiveType<"string">} arrangementId
 * @param {ActionParam.PrimitiveType<"string">} [canonicalTargetId]
 * @param {ActionParam.PrimitiveType<"timestamp">} createdAt
 * @param {ActionParam.PrimitiveType<"boolean">} egressPermitted
 * @param {ActionParam.PrimitiveType<"string">} entityId
 * @param {ActionParam.PrimitiveType<"string">} executionMode
 * @param {ActionParam.PrimitiveType<"double">} gain
 * @param {ActionParam.PrimitiveType<"string">} governanceStatus
 * @param {ActionParam.PrimitiveType<"boolean">} muted
 * @param {ActionParam.PrimitiveType<"string">} [ontologyVerificationState]
 * @param {ActionParam.PrimitiveType<"integer">} rawAudioBytesSent
 * @param {ActionParam.PrimitiveType<"string">} [repositoryAnchorId]
 * @param {ActionParam.PrimitiveType<"boolean">} solo
 * @param {ActionParam.PrimitiveType<"string">} stemId
 * @param {ActionParam.PrimitiveType<"timestamp">} [updatedAt]
 * @param {ActionParam.PrimitiveType<"string">} validationDigest
 */
export interface updateStemMixState extends ActionDefinition<updateStemMixState.Signatures> {
  __DefinitionMetadata?: {
    apiName: 'updateStemMixState';
    description: 'Records a 5-stem live mixer snapshot (kick, perc, bass, chords, lead) with mute/solo/gain.';
    displayName: 'Update Stem Mix State';
    modifiedEntities: {
      StemMixState: {
        created: true;
        modified: false;
      };
    };
    parameters: updateStemMixState.ParamsDefinition;
    rid: 'ri.action.update-stem-mix-state';
    status: 'ACTIVE';
    type: 'action';
    unsanitizedApiName: 'update-stem-mix-state';

    signatures: updateStemMixState.Signatures;
  };
  apiName: 'updateStemMixState';
  type: 'action';
  unsanitizedApiName: 'update-stem-mix-state';
  osdkMetadata: typeof $osdkMetadata;
}

export const updateStemMixState: updateStemMixState = {
  apiName: 'updateStemMixState',
  type: 'action',
  unsanitizedApiName: 'update-stem-mix-state',
  osdkMetadata: $osdkMetadata,
};
