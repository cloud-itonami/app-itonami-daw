import type {
  ActionDefinition,
  ActionMetadata,
  ActionParam,
  ActionReturnTypeForOptions,
  ApplyActionOptions,
  ApplyBatchActionOptions,
} from '@osdk/client';
import { $osdkMetadata } from '../../OntologyMetadata.js';

export namespace createSongArrangement {
  // Represents the definition of the parameters for the action
  export type ParamsDefinition = {
    arrangementName: {
      displayName: 'ArrangementName';
      multiplicity: false;
      nullable: false;
      type: 'string';
    };
    bpm: {
      displayName: 'Bpm';
      multiplicity: false;
      nullable: false;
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
    musicalKey: {
      displayName: 'MusicalKey';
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
    sceneCount: {
      displayName: 'SceneCount';
      multiplicity: false;
      nullable: false;
      type: 'integer';
    };
    seed: {
      displayName: 'Seed';
      multiplicity: false;
      nullable: false;
      type: 'integer';
    };
    swingPercent: {
      displayName: 'SwingPercent';
      multiplicity: false;
      nullable: false;
      type: 'double';
    };
    templateId: {
      displayName: 'TemplateId';
      multiplicity: false;
      nullable: true;
      type: 'string';
    };
    totalBars: {
      displayName: 'TotalBars';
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
    workspaceSessionId: {
      displayName: 'WorkspaceSessionId';
      multiplicity: false;
      nullable: false;
      type: 'string';
    };
  };

  /**
   * Creates a multi-section procedural SongArrangement enforcing JUN-1837 and zero raw audio egress.
   */
  export interface Params {
    readonly arrangementName: ActionParam.PrimitiveType<'string'>;

    readonly bpm: ActionParam.PrimitiveType<'double'>;

    readonly canonicalTargetId?: ActionParam.PrimitiveType<'string'> | null;

    readonly createdAt: ActionParam.PrimitiveType<'timestamp'>;

    readonly egressPermitted: ActionParam.PrimitiveType<'boolean'>;

    readonly entityId: ActionParam.PrimitiveType<'string'>;

    readonly executionMode: ActionParam.PrimitiveType<'string'>;

    readonly governanceStatus: ActionParam.PrimitiveType<'string'>;

    readonly musicalKey: ActionParam.PrimitiveType<'string'>;

    readonly officialEndorsement: ActionParam.PrimitiveType<'boolean'>;

    readonly ontologyVerificationState?: ActionParam.PrimitiveType<'string'> | null;

    readonly rawAudioBytesSent: ActionParam.PrimitiveType<'integer'>;

    readonly repositoryAnchorId?: ActionParam.PrimitiveType<'string'> | null;

    readonly rightsStatus: ActionParam.PrimitiveType<'string'>;

    readonly sceneCount: ActionParam.PrimitiveType<'integer'>;

    readonly seed: ActionParam.PrimitiveType<'integer'>;

    readonly swingPercent: ActionParam.PrimitiveType<'double'>;

    readonly templateId?: ActionParam.PrimitiveType<'string'> | null;

    readonly totalBars: ActionParam.PrimitiveType<'integer'>;

    readonly updatedAt?: ActionParam.PrimitiveType<'timestamp'> | null;

    readonly usesCopyrightedSamplesOrMelodies: ActionParam.PrimitiveType<'boolean'>;

    readonly validationDigest: ActionParam.PrimitiveType<'string'>;

    readonly workspaceSessionId: ActionParam.PrimitiveType<'string'>;
  }

  // Represents a fqn of the action
  export interface Signatures {
    /**
     * Creates a multi-section procedural SongArrangement enforcing JUN-1837 and zero raw audio egress.
     */
    applyAction<OP extends ApplyActionOptions>(
      args: createSongArrangement.Params,
      options?: OP,
    ): Promise<ActionReturnTypeForOptions<OP>>;

    batchApplyAction<OP extends ApplyBatchActionOptions>(
      args: ReadonlyArray<createSongArrangement.Params>,
      options?: OP,
    ): Promise<ActionReturnTypeForOptions<OP>>;
  }
}

/**
 * Creates a multi-section procedural SongArrangement enforcing JUN-1837 and zero raw audio egress.
 *
 * **Note on null values:** _For optional parameters, explicitly providing a null value instead of undefined
 * can change the behavior of the applied action. If prefills are configured, null prevents them
 * from being applied. If a parameter modifies an object's property, null will clear the data from
 * the object, whereas undefined would not modify that property._
 * @param {ActionParam.PrimitiveType<"string">} arrangementName
 * @param {ActionParam.PrimitiveType<"double">} bpm
 * @param {ActionParam.PrimitiveType<"string">} [canonicalTargetId]
 * @param {ActionParam.PrimitiveType<"timestamp">} createdAt
 * @param {ActionParam.PrimitiveType<"boolean">} egressPermitted
 * @param {ActionParam.PrimitiveType<"string">} entityId
 * @param {ActionParam.PrimitiveType<"string">} executionMode
 * @param {ActionParam.PrimitiveType<"string">} governanceStatus
 * @param {ActionParam.PrimitiveType<"string">} musicalKey
 * @param {ActionParam.PrimitiveType<"boolean">} officialEndorsement
 * @param {ActionParam.PrimitiveType<"string">} [ontologyVerificationState]
 * @param {ActionParam.PrimitiveType<"integer">} rawAudioBytesSent
 * @param {ActionParam.PrimitiveType<"string">} [repositoryAnchorId]
 * @param {ActionParam.PrimitiveType<"string">} rightsStatus
 * @param {ActionParam.PrimitiveType<"integer">} sceneCount
 * @param {ActionParam.PrimitiveType<"integer">} seed
 * @param {ActionParam.PrimitiveType<"double">} swingPercent
 * @param {ActionParam.PrimitiveType<"string">} [templateId]
 * @param {ActionParam.PrimitiveType<"integer">} totalBars
 * @param {ActionParam.PrimitiveType<"timestamp">} [updatedAt]
 * @param {ActionParam.PrimitiveType<"boolean">} usesCopyrightedSamplesOrMelodies
 * @param {ActionParam.PrimitiveType<"string">} validationDigest
 * @param {ActionParam.PrimitiveType<"string">} workspaceSessionId
 */
export interface createSongArrangement extends ActionDefinition<createSongArrangement.Signatures> {
  __DefinitionMetadata?: {
    apiName: 'createSongArrangement';
    description: 'Creates a multi-section procedural SongArrangement enforcing JUN-1837 and zero raw audio egress.';
    displayName: 'Create Song Arrangement';
    modifiedEntities: {
      SongArrangement: {
        created: true;
        modified: false;
      };
    };
    parameters: createSongArrangement.ParamsDefinition;
    rid: 'ri.action.create-song-arrangement';
    status: 'ACTIVE';
    type: 'action';
    unsanitizedApiName: 'create-song-arrangement';

    signatures: createSongArrangement.Signatures;
  };
  apiName: 'createSongArrangement';
  type: 'action';
  unsanitizedApiName: 'create-song-arrangement';
  osdkMetadata: typeof $osdkMetadata;
}

export const createSongArrangement: createSongArrangement = {
  apiName: 'createSongArrangement',
  type: 'action',
  unsanitizedApiName: 'create-song-arrangement',
  osdkMetadata: $osdkMetadata,
};
