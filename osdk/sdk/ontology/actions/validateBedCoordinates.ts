import type {
  ActionDefinition,
  ActionMetadata,
  ActionParam,
  ActionReturnTypeForOptions,
  ApplyActionOptions,
  ApplyBatchActionOptions,
} from '@osdk/client';
import { $osdkMetadata } from '../../OntologyMetadata.js';

export namespace validateBedCoordinates {
  // Represents the definition of the parameters for the action
  export type ParamsDefinition = {
    admMetadata: {
      displayName: 'AdmMetadata';
      multiplicity: false;
      nullable: false;
      type: 'string';
    };
    bedFormat: {
      displayName: 'BedFormat';
      multiplicity: false;
      nullable: false;
      type: 'string';
    };
    bedId: {
      displayName: 'BedId';
      multiplicity: false;
      nullable: false;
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
    normalizedCoordinates: {
      displayName: 'NormalizedCoordinates';
      multiplicity: false;
      nullable: false;
      type: 'string';
    };
    sessionId: {
      displayName: 'SessionId';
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
    validationDigest: {
      displayName: 'ValidationDigest';
      multiplicity: false;
      nullable: false;
      type: 'string';
    };
  };

  /**
   * Validates normalized audio-object coordinates against the bed format and emits ADM metadata per ITU-R BS.2076-3.
   */
  export interface Params {
    readonly admMetadata: ActionParam.PrimitiveType<'string'>;

    readonly bedFormat: ActionParam.PrimitiveType<'string'>;

    readonly bedId: ActionParam.PrimitiveType<'string'>;

    readonly createdAt: ActionParam.PrimitiveType<'timestamp'>;

    readonly egressPermitted: ActionParam.PrimitiveType<'boolean'>;

    readonly executionMode: ActionParam.PrimitiveType<'string'>;

    readonly governanceStatus: ActionParam.PrimitiveType<'string'>;

    readonly normalizedCoordinates: ActionParam.PrimitiveType<'string'>;

    readonly sessionId?: ActionParam.PrimitiveType<'string'> | null;

    readonly updatedAt?: ActionParam.PrimitiveType<'timestamp'> | null;

    readonly validationDigest: ActionParam.PrimitiveType<'string'>;
  }

  // Represents a fqn of the action
  export interface Signatures {
    /**
     * Validates normalized audio-object coordinates against the bed format and emits ADM metadata per ITU-R BS.2076-3.
     */
    applyAction<OP extends ApplyActionOptions>(
      args: validateBedCoordinates.Params,
      options?: OP,
    ): Promise<ActionReturnTypeForOptions<OP>>;

    batchApplyAction<OP extends ApplyBatchActionOptions>(
      args: ReadonlyArray<validateBedCoordinates.Params>,
      options?: OP,
    ): Promise<ActionReturnTypeForOptions<OP>>;
  }
}

/**
 * Validates normalized audio-object coordinates against the bed format and emits ADM metadata per ITU-R BS.2076-3.
 *
 * **Note on null values:** _For optional parameters, explicitly providing a null value instead of undefined
 * can change the behavior of the applied action. If prefills are configured, null prevents them
 * from being applied. If a parameter modifies an object's property, null will clear the data from
 * the object, whereas undefined would not modify that property._
 * @param {ActionParam.PrimitiveType<"string">} admMetadata
 * @param {ActionParam.PrimitiveType<"string">} bedFormat
 * @param {ActionParam.PrimitiveType<"string">} bedId
 * @param {ActionParam.PrimitiveType<"timestamp">} createdAt
 * @param {ActionParam.PrimitiveType<"boolean">} egressPermitted
 * @param {ActionParam.PrimitiveType<"string">} executionMode
 * @param {ActionParam.PrimitiveType<"string">} governanceStatus
 * @param {ActionParam.PrimitiveType<"string">} normalizedCoordinates
 * @param {ActionParam.PrimitiveType<"string">} [sessionId]
 * @param {ActionParam.PrimitiveType<"timestamp">} [updatedAt]
 * @param {ActionParam.PrimitiveType<"string">} validationDigest
 */
export interface validateBedCoordinates extends ActionDefinition<validateBedCoordinates.Signatures> {
  __DefinitionMetadata?: {
    apiName: 'validateBedCoordinates';
    description: 'Validates normalized audio-object coordinates against the bed format and emits ADM metadata per ITU-R BS.2076-3.';
    displayName: 'Validate Bed Coordinates';
    modifiedEntities: {
      AudioObjectBed: {
        created: true;
        modified: false;
      };
    };
    parameters: validateBedCoordinates.ParamsDefinition;
    rid: 'ri.action.validate-bed-coordinates';
    status: 'ACTIVE';
    type: 'action';
    unsanitizedApiName: 'validate-bed-coordinates';

    signatures: validateBedCoordinates.Signatures;
  };
  apiName: 'validateBedCoordinates';
  type: 'action';
  unsanitizedApiName: 'validate-bed-coordinates';
  osdkMetadata: typeof $osdkMetadata;
}

export const validateBedCoordinates: validateBedCoordinates = {
  apiName: 'validateBedCoordinates',
  type: 'action',
  unsanitizedApiName: 'validate-bed-coordinates',
  osdkMetadata: $osdkMetadata,
};
