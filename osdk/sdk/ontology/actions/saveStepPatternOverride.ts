import type {
  ActionDefinition,
  ActionMetadata,
  ActionParam,
  ActionReturnTypeForOptions,
  ApplyActionOptions,
  ApplyBatchActionOptions,
} from '@osdk/client';
import { $osdkMetadata } from '../../OntologyMetadata.js';

export namespace saveStepPatternOverride {
  // Represents the definition of the parameters for the action
  export type ParamsDefinition = {
    activeStepCount: {
      displayName: 'ActiveStepCount';
      multiplicity: false;
      nullable: false;
      type: 'integer';
    };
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
    governanceStatus: {
      displayName: 'GovernanceStatus';
      multiplicity: false;
      nullable: false;
      type: 'string';
    };
    ontologyVerificationState: {
      displayName: 'OntologyVerificationState';
      multiplicity: false;
      nullable: true;
      type: 'string';
    };
    patternJson: {
      displayName: 'PatternJson';
      multiplicity: false;
      nullable: false;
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
    stepsPerBar: {
      displayName: 'StepsPerBar';
      multiplicity: false;
      nullable: false;
      type: 'integer';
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
   * Records a 12-step or 16-step drum sequencer override pattern for a SongArrangement.
   */
  export interface Params {
    readonly activeStepCount: ActionParam.PrimitiveType<'integer'>;

    readonly arrangementId: ActionParam.PrimitiveType<'string'>;

    readonly canonicalTargetId?: ActionParam.PrimitiveType<'string'> | null;

    readonly createdAt: ActionParam.PrimitiveType<'timestamp'>;

    readonly egressPermitted: ActionParam.PrimitiveType<'boolean'>;

    readonly entityId: ActionParam.PrimitiveType<'string'>;

    readonly executionMode: ActionParam.PrimitiveType<'string'>;

    readonly governanceStatus: ActionParam.PrimitiveType<'string'>;

    readonly ontologyVerificationState?: ActionParam.PrimitiveType<'string'> | null;

    readonly patternJson: ActionParam.PrimitiveType<'string'>;

    readonly rawAudioBytesSent: ActionParam.PrimitiveType<'integer'>;

    readonly repositoryAnchorId?: ActionParam.PrimitiveType<'string'> | null;

    readonly stepsPerBar: ActionParam.PrimitiveType<'integer'>;

    readonly updatedAt?: ActionParam.PrimitiveType<'timestamp'> | null;

    readonly validationDigest: ActionParam.PrimitiveType<'string'>;
  }

  // Represents a fqn of the action
  export interface Signatures {
    /**
     * Records a 12-step or 16-step drum sequencer override pattern for a SongArrangement.
     */
    applyAction<OP extends ApplyActionOptions>(
      args: saveStepPatternOverride.Params,
      options?: OP,
    ): Promise<ActionReturnTypeForOptions<OP>>;

    batchApplyAction<OP extends ApplyBatchActionOptions>(
      args: ReadonlyArray<saveStepPatternOverride.Params>,
      options?: OP,
    ): Promise<ActionReturnTypeForOptions<OP>>;
  }
}

/**
 * Records a 12-step or 16-step drum sequencer override pattern for a SongArrangement.
 *
 * **Note on null values:** _For optional parameters, explicitly providing a null value instead of undefined
 * can change the behavior of the applied action. If prefills are configured, null prevents them
 * from being applied. If a parameter modifies an object's property, null will clear the data from
 * the object, whereas undefined would not modify that property._
 * @param {ActionParam.PrimitiveType<"integer">} activeStepCount
 * @param {ActionParam.PrimitiveType<"string">} arrangementId
 * @param {ActionParam.PrimitiveType<"string">} [canonicalTargetId]
 * @param {ActionParam.PrimitiveType<"timestamp">} createdAt
 * @param {ActionParam.PrimitiveType<"boolean">} egressPermitted
 * @param {ActionParam.PrimitiveType<"string">} entityId
 * @param {ActionParam.PrimitiveType<"string">} executionMode
 * @param {ActionParam.PrimitiveType<"string">} governanceStatus
 * @param {ActionParam.PrimitiveType<"string">} [ontologyVerificationState]
 * @param {ActionParam.PrimitiveType<"string">} patternJson
 * @param {ActionParam.PrimitiveType<"integer">} rawAudioBytesSent
 * @param {ActionParam.PrimitiveType<"string">} [repositoryAnchorId]
 * @param {ActionParam.PrimitiveType<"integer">} stepsPerBar
 * @param {ActionParam.PrimitiveType<"timestamp">} [updatedAt]
 * @param {ActionParam.PrimitiveType<"string">} validationDigest
 */
export interface saveStepPatternOverride extends ActionDefinition<saveStepPatternOverride.Signatures> {
  __DefinitionMetadata?: {
    apiName: 'saveStepPatternOverride';
    description: 'Records a 12-step or 16-step drum sequencer override pattern for a SongArrangement.';
    displayName: 'Save Step Pattern Override';
    modifiedEntities: {
      StepPatternOverride: {
        created: true;
        modified: false;
      };
    };
    parameters: saveStepPatternOverride.ParamsDefinition;
    rid: 'ri.action.save-step-pattern-override';
    status: 'ACTIVE';
    type: 'action';
    unsanitizedApiName: 'save-step-pattern-override';

    signatures: saveStepPatternOverride.Signatures;
  };
  apiName: 'saveStepPatternOverride';
  type: 'action';
  unsanitizedApiName: 'save-step-pattern-override';
  osdkMetadata: typeof $osdkMetadata;
}

export const saveStepPatternOverride: saveStepPatternOverride = {
  apiName: 'saveStepPatternOverride',
  type: 'action',
  unsanitizedApiName: 'save-step-pattern-override',
  osdkMetadata: $osdkMetadata,
};
