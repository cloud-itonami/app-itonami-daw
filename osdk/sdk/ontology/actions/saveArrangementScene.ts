import type {
  ActionDefinition,
  ActionMetadata,
  ActionParam,
  ActionReturnTypeForOptions,
  ApplyActionOptions,
  ApplyBatchActionOptions,
} from '@osdk/client';
import { $osdkMetadata } from '../../OntologyMetadata.js';

export namespace saveArrangementScene {
  // Represents the definition of the parameters for the action
  export type ParamsDefinition = {
    arrangementId: {
      displayName: 'ArrangementId';
      multiplicity: false;
      nullable: false;
      type: 'string';
    };
    bars: {
      displayName: 'Bars';
      multiplicity: false;
      nullable: false;
      type: 'integer';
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
    officialEndorsement: {
      displayName: 'OfficialEndorsement';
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
    presetId: {
      displayName: 'PresetId';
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
    rightsStatus: {
      displayName: 'RightsStatus';
      multiplicity: false;
      nullable: false;
      type: 'string';
    };
    sceneOrder: {
      displayName: 'SceneOrder';
      multiplicity: false;
      nullable: false;
      type: 'integer';
    };
    section: {
      displayName: 'Section';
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
    usesCopyrightedSamplesOrMelodies: {
      displayName: 'UsesCopyrightedSamplesOrMelodies';
      multiplicity: false;
      nullable: false;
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
   * Records a scene block belonging to a SongArrangement with section type, bar length, and preset ID.
   */
  export interface Params {
    readonly arrangementId: ActionParam.PrimitiveType<'string'>;

    readonly bars: ActionParam.PrimitiveType<'integer'>;

    readonly canonicalTargetId?: ActionParam.PrimitiveType<'string'> | null;

    readonly createdAt: ActionParam.PrimitiveType<'timestamp'>;

    readonly egressPermitted: ActionParam.PrimitiveType<'boolean'>;

    readonly energy: ActionParam.PrimitiveType<'double'>;

    readonly entityId: ActionParam.PrimitiveType<'string'>;

    readonly executionMode: ActionParam.PrimitiveType<'string'>;

    readonly governanceStatus: ActionParam.PrimitiveType<'string'>;

    readonly officialEndorsement: ActionParam.PrimitiveType<'boolean'>;

    readonly ontologyVerificationState?: ActionParam.PrimitiveType<'string'> | null;

    readonly presetId: ActionParam.PrimitiveType<'string'>;

    readonly rawAudioBytesSent: ActionParam.PrimitiveType<'integer'>;

    readonly repositoryAnchorId?: ActionParam.PrimitiveType<'string'> | null;

    readonly rightsStatus: ActionParam.PrimitiveType<'string'>;

    readonly sceneOrder: ActionParam.PrimitiveType<'integer'>;

    readonly section: ActionParam.PrimitiveType<'string'>;

    readonly updatedAt?: ActionParam.PrimitiveType<'timestamp'> | null;

    readonly usesCopyrightedSamplesOrMelodies: ActionParam.PrimitiveType<'boolean'>;

    readonly validationDigest: ActionParam.PrimitiveType<'string'>;
  }

  // Represents a fqn of the action
  export interface Signatures {
    /**
     * Records a scene block belonging to a SongArrangement with section type, bar length, and preset ID.
     */
    applyAction<OP extends ApplyActionOptions>(
      args: saveArrangementScene.Params,
      options?: OP,
    ): Promise<ActionReturnTypeForOptions<OP>>;

    batchApplyAction<OP extends ApplyBatchActionOptions>(
      args: ReadonlyArray<saveArrangementScene.Params>,
      options?: OP,
    ): Promise<ActionReturnTypeForOptions<OP>>;
  }
}

/**
 * Records a scene block belonging to a SongArrangement with section type, bar length, and preset ID.
 *
 * **Note on null values:** _For optional parameters, explicitly providing a null value instead of undefined
 * can change the behavior of the applied action. If prefills are configured, null prevents them
 * from being applied. If a parameter modifies an object's property, null will clear the data from
 * the object, whereas undefined would not modify that property._
 * @param {ActionParam.PrimitiveType<"string">} arrangementId
 * @param {ActionParam.PrimitiveType<"integer">} bars
 * @param {ActionParam.PrimitiveType<"string">} [canonicalTargetId]
 * @param {ActionParam.PrimitiveType<"timestamp">} createdAt
 * @param {ActionParam.PrimitiveType<"boolean">} egressPermitted
 * @param {ActionParam.PrimitiveType<"double">} energy
 * @param {ActionParam.PrimitiveType<"string">} entityId
 * @param {ActionParam.PrimitiveType<"string">} executionMode
 * @param {ActionParam.PrimitiveType<"string">} governanceStatus
 * @param {ActionParam.PrimitiveType<"boolean">} officialEndorsement
 * @param {ActionParam.PrimitiveType<"string">} [ontologyVerificationState]
 * @param {ActionParam.PrimitiveType<"string">} presetId
 * @param {ActionParam.PrimitiveType<"integer">} rawAudioBytesSent
 * @param {ActionParam.PrimitiveType<"string">} [repositoryAnchorId]
 * @param {ActionParam.PrimitiveType<"string">} rightsStatus
 * @param {ActionParam.PrimitiveType<"integer">} sceneOrder
 * @param {ActionParam.PrimitiveType<"string">} section
 * @param {ActionParam.PrimitiveType<"timestamp">} [updatedAt]
 * @param {ActionParam.PrimitiveType<"boolean">} usesCopyrightedSamplesOrMelodies
 * @param {ActionParam.PrimitiveType<"string">} validationDigest
 */
export interface saveArrangementScene extends ActionDefinition<saveArrangementScene.Signatures> {
  __DefinitionMetadata?: {
    apiName: 'saveArrangementScene';
    description: 'Records a scene block belonging to a SongArrangement with section type, bar length, and preset ID.';
    displayName: 'Save Arrangement Scene';
    modifiedEntities: {
      ArrangementScene: {
        created: true;
        modified: false;
      };
    };
    parameters: saveArrangementScene.ParamsDefinition;
    rid: 'ri.action.save-arrangement-scene';
    status: 'ACTIVE';
    type: 'action';
    unsanitizedApiName: 'save-arrangement-scene';

    signatures: saveArrangementScene.Signatures;
  };
  apiName: 'saveArrangementScene';
  type: 'action';
  unsanitizedApiName: 'save-arrangement-scene';
  osdkMetadata: typeof $osdkMetadata;
}

export const saveArrangementScene: saveArrangementScene = {
  apiName: 'saveArrangementScene',
  type: 'action',
  unsanitizedApiName: 'save-arrangement-scene',
  osdkMetadata: $osdkMetadata,
};
