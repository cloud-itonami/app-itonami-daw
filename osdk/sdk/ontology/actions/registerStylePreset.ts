import type {
  ActionDefinition,
  ActionMetadata,
  ActionParam,
  ActionReturnTypeForOptions,
  ApplyActionOptions,
  ApplyBatchActionOptions,
} from '@osdk/client';
import { $osdkMetadata } from '../../OntologyMetadata.js';

export namespace registerStylePreset {
  // Represents the definition of the parameters for the action
  export type ParamsDefinition = {
    bpmMax: {
      displayName: 'BpmMax';
      multiplicity: false;
      nullable: false;
      type: 'double';
    };
    bpmMin: {
      displayName: 'BpmMin';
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
    defaultBpm: {
      displayName: 'DefaultBpm';
      multiplicity: false;
      nullable: false;
      type: 'double';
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
    family: {
      displayName: 'Family';
      multiplicity: false;
      nullable: false;
      type: 'string';
    };
    generationPromptTemplate: {
      displayName: 'GenerationPromptTemplate';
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
    labelEn: {
      displayName: 'LabelEn';
      multiplicity: false;
      nullable: false;
      type: 'string';
    };
    labelJa: {
      displayName: 'LabelJa';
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
    preferredCamelotKeys: {
      displayName: 'PreferredCamelotKeys';
      multiplicity: false;
      nullable: false;
      type: 'string';
    };
    presetId: {
      displayName: 'PresetId';
      multiplicity: false;
      nullable: false;
      type: 'string';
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
    swingPercent: {
      displayName: 'SwingPercent';
      multiplicity: false;
      nullable: false;
      type: 'double';
    };
    timeSignature: {
      displayName: 'TimeSignature';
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
   * Registers an original, non-infringing procedural musical-structure preset (AWAI-5114 / JUN-1837).
   */
  export interface Params {
    readonly bpmMax: ActionParam.PrimitiveType<'double'>;

    readonly bpmMin: ActionParam.PrimitiveType<'double'>;

    readonly canonicalTargetId?: ActionParam.PrimitiveType<'string'> | null;

    readonly createdAt: ActionParam.PrimitiveType<'timestamp'>;

    readonly defaultBpm: ActionParam.PrimitiveType<'double'>;

    readonly egressPermitted: ActionParam.PrimitiveType<'boolean'>;

    readonly entityId: ActionParam.PrimitiveType<'string'>;

    readonly executionMode: ActionParam.PrimitiveType<'string'>;

    readonly family: ActionParam.PrimitiveType<'string'>;

    readonly generationPromptTemplate: ActionParam.PrimitiveType<'string'>;

    readonly governanceStatus: ActionParam.PrimitiveType<'string'>;

    readonly labelEn: ActionParam.PrimitiveType<'string'>;

    readonly labelJa: ActionParam.PrimitiveType<'string'>;

    readonly officialEndorsement: ActionParam.PrimitiveType<'boolean'>;

    readonly ontologyVerificationState?: ActionParam.PrimitiveType<'string'> | null;

    readonly preferredCamelotKeys: ActionParam.PrimitiveType<'string'>;

    readonly presetId: ActionParam.PrimitiveType<'string'>;

    readonly repositoryAnchorId?: ActionParam.PrimitiveType<'string'> | null;

    readonly rightsStatus: ActionParam.PrimitiveType<'string'>;

    readonly swingPercent: ActionParam.PrimitiveType<'double'>;

    readonly timeSignature: ActionParam.PrimitiveType<'string'>;

    readonly updatedAt?: ActionParam.PrimitiveType<'timestamp'> | null;

    readonly usesCopyrightedSamplesOrMelodies: ActionParam.PrimitiveType<'boolean'>;

    readonly validationDigest: ActionParam.PrimitiveType<'string'>;
  }

  // Represents a fqn of the action
  export interface Signatures {
    /**
     * Registers an original, non-infringing procedural musical-structure preset (AWAI-5114 / JUN-1837).
     */
    applyAction<OP extends ApplyActionOptions>(
      args: registerStylePreset.Params,
      options?: OP,
    ): Promise<ActionReturnTypeForOptions<OP>>;

    batchApplyAction<OP extends ApplyBatchActionOptions>(
      args: ReadonlyArray<registerStylePreset.Params>,
      options?: OP,
    ): Promise<ActionReturnTypeForOptions<OP>>;
  }
}

/**
 * Registers an original, non-infringing procedural musical-structure preset (AWAI-5114 / JUN-1837).
 *
 * **Note on null values:** _For optional parameters, explicitly providing a null value instead of undefined
 * can change the behavior of the applied action. If prefills are configured, null prevents them
 * from being applied. If a parameter modifies an object's property, null will clear the data from
 * the object, whereas undefined would not modify that property._
 * @param {ActionParam.PrimitiveType<"double">} bpmMax
 * @param {ActionParam.PrimitiveType<"double">} bpmMin
 * @param {ActionParam.PrimitiveType<"string">} [canonicalTargetId]
 * @param {ActionParam.PrimitiveType<"timestamp">} createdAt
 * @param {ActionParam.PrimitiveType<"double">} defaultBpm
 * @param {ActionParam.PrimitiveType<"boolean">} egressPermitted
 * @param {ActionParam.PrimitiveType<"string">} entityId
 * @param {ActionParam.PrimitiveType<"string">} executionMode
 * @param {ActionParam.PrimitiveType<"string">} family
 * @param {ActionParam.PrimitiveType<"string">} generationPromptTemplate
 * @param {ActionParam.PrimitiveType<"string">} governanceStatus
 * @param {ActionParam.PrimitiveType<"string">} labelEn
 * @param {ActionParam.PrimitiveType<"string">} labelJa
 * @param {ActionParam.PrimitiveType<"boolean">} officialEndorsement
 * @param {ActionParam.PrimitiveType<"string">} [ontologyVerificationState]
 * @param {ActionParam.PrimitiveType<"string">} preferredCamelotKeys
 * @param {ActionParam.PrimitiveType<"string">} presetId
 * @param {ActionParam.PrimitiveType<"string">} [repositoryAnchorId]
 * @param {ActionParam.PrimitiveType<"string">} rightsStatus
 * @param {ActionParam.PrimitiveType<"double">} swingPercent
 * @param {ActionParam.PrimitiveType<"string">} timeSignature
 * @param {ActionParam.PrimitiveType<"timestamp">} [updatedAt]
 * @param {ActionParam.PrimitiveType<"boolean">} usesCopyrightedSamplesOrMelodies
 * @param {ActionParam.PrimitiveType<"string">} validationDigest
 */
export interface registerStylePreset extends ActionDefinition<registerStylePreset.Signatures> {
  __DefinitionMetadata?: {
    apiName: 'registerStylePreset';
    description: 'Registers an original, non-infringing procedural musical-structure preset (AWAI-5114 / JUN-1837).';
    displayName: 'Register Structural Style Preset';
    modifiedEntities: {
      StructuralStylePreset: {
        created: true;
        modified: false;
      };
    };
    parameters: registerStylePreset.ParamsDefinition;
    rid: 'ri.action.register-style-preset';
    status: 'ACTIVE';
    type: 'action';
    unsanitizedApiName: 'register-style-preset';

    signatures: registerStylePreset.Signatures;
  };
  apiName: 'registerStylePreset';
  type: 'action';
  unsanitizedApiName: 'register-style-preset';
  osdkMetadata: typeof $osdkMetadata;
}

export const registerStylePreset: registerStylePreset = {
  apiName: 'registerStylePreset',
  type: 'action',
  unsanitizedApiName: 'register-style-preset',
  osdkMetadata: $osdkMetadata,
};
