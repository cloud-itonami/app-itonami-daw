import type {
  ActionDefinition,
  ActionMetadata,
  ActionParam,
  ActionReturnTypeForOptions,
  ApplyActionOptions,
  ApplyBatchActionOptions,
} from '@osdk/client';
import { $osdkMetadata } from '../../OntologyMetadata.js';

export namespace rotateSigningKey {
  // Represents the definition of the parameters for the action
  export type ParamsDefinition = {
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
    issuedAt: {
      displayName: 'IssuedAt';
      multiplicity: false;
      nullable: false;
      type: 'timestamp';
    };
    lastRotationAt: {
      displayName: 'LastRotationAt';
      multiplicity: false;
      nullable: true;
      type: 'timestamp';
    };
    nextUpdateAt: {
      displayName: 'NextUpdateAt';
      multiplicity: false;
      nullable: true;
      type: 'timestamp';
    };
    packageId: {
      displayName: 'PackageId';
      multiplicity: false;
      nullable: true;
      type: 'string';
    };
    publisherId: {
      displayName: 'PublisherId';
      multiplicity: false;
      nullable: false;
      type: 'string';
    };
    revocationListVersion: {
      displayName: 'RevocationListVersion';
      multiplicity: false;
      nullable: false;
      type: 'integer';
    };
    rotationId: {
      displayName: 'RotationId';
      multiplicity: false;
      nullable: true;
      type: 'string';
    };
    signingKeyFingerprint: {
      displayName: 'SigningKeyFingerprint';
      multiplicity: false;
      nullable: false;
      type: 'string';
    };
    trustEnabled: {
      displayName: 'TrustEnabled';
      multiplicity: false;
      nullable: true;
      type: 'boolean';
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
   * Performs a compare-and-swap key rotation: the currently trusted fingerprint must match before replacement, and every retired fingerprint is retained.
   */
  export interface Params {
    readonly createdAt: ActionParam.PrimitiveType<'timestamp'>;

    readonly egressPermitted: ActionParam.PrimitiveType<'boolean'>;

    readonly executionMode: ActionParam.PrimitiveType<'string'>;

    readonly governanceStatus: ActionParam.PrimitiveType<'string'>;

    readonly issuedAt: ActionParam.PrimitiveType<'timestamp'>;

    readonly lastRotationAt?: ActionParam.PrimitiveType<'timestamp'> | null;

    readonly nextUpdateAt?: ActionParam.PrimitiveType<'timestamp'> | null;

    readonly packageId?: ActionParam.PrimitiveType<'string'> | null;

    readonly publisherId: ActionParam.PrimitiveType<'string'>;

    readonly revocationListVersion: ActionParam.PrimitiveType<'integer'>;

    readonly rotationId?: ActionParam.PrimitiveType<'string'> | null;

    readonly signingKeyFingerprint: ActionParam.PrimitiveType<'string'>;

    readonly trustEnabled?: ActionParam.PrimitiveType<'boolean'> | null;

    readonly updatedAt?: ActionParam.PrimitiveType<'timestamp'> | null;

    readonly validationDigest: ActionParam.PrimitiveType<'string'>;
  }

  // Represents a fqn of the action
  export interface Signatures {
    /**
     * Performs a compare-and-swap key rotation: the currently trusted fingerprint must match before replacement, and every retired fingerprint is retained.
     */
    applyAction<OP extends ApplyActionOptions>(
      args: rotateSigningKey.Params,
      options?: OP,
    ): Promise<ActionReturnTypeForOptions<OP>>;

    batchApplyAction<OP extends ApplyBatchActionOptions>(
      args: ReadonlyArray<rotateSigningKey.Params>,
      options?: OP,
    ): Promise<ActionReturnTypeForOptions<OP>>;
  }
}

/**
 * Performs a compare-and-swap key rotation: the currently trusted fingerprint must match before replacement, and every retired fingerprint is retained.
 *
 * **Note on null values:** _For optional parameters, explicitly providing a null value instead of undefined
 * can change the behavior of the applied action. If prefills are configured, null prevents them
 * from being applied. If a parameter modifies an object's property, null will clear the data from
 * the object, whereas undefined would not modify that property._
 * @param {ActionParam.PrimitiveType<"timestamp">} createdAt
 * @param {ActionParam.PrimitiveType<"boolean">} egressPermitted
 * @param {ActionParam.PrimitiveType<"string">} executionMode
 * @param {ActionParam.PrimitiveType<"string">} governanceStatus
 * @param {ActionParam.PrimitiveType<"timestamp">} issuedAt
 * @param {ActionParam.PrimitiveType<"timestamp">} [lastRotationAt]
 * @param {ActionParam.PrimitiveType<"timestamp">} [nextUpdateAt]
 * @param {ActionParam.PrimitiveType<"string">} [packageId]
 * @param {ActionParam.PrimitiveType<"string">} publisherId
 * @param {ActionParam.PrimitiveType<"integer">} revocationListVersion
 * @param {ActionParam.PrimitiveType<"string">} [rotationId]
 * @param {ActionParam.PrimitiveType<"string">} signingKeyFingerprint
 * @param {ActionParam.PrimitiveType<"boolean">} [trustEnabled]
 * @param {ActionParam.PrimitiveType<"timestamp">} [updatedAt]
 * @param {ActionParam.PrimitiveType<"string">} validationDigest
 */
export interface rotateSigningKey extends ActionDefinition<rotateSigningKey.Signatures> {
  __DefinitionMetadata?: {
    apiName: 'rotateSigningKey';
    description: 'Performs a compare-and-swap key rotation: the currently trusted fingerprint must match before replacement, and every retired fingerprint is retained.';
    displayName: 'Rotate Signing Key';
    modifiedEntities: {
      PublisherTrustRecord: {
        created: true;
        modified: false;
      };
    };
    parameters: rotateSigningKey.ParamsDefinition;
    rid: 'ri.action.rotate-signing-key';
    status: 'ACTIVE';
    type: 'action';
    unsanitizedApiName: 'rotate-signing-key';

    signatures: rotateSigningKey.Signatures;
  };
  apiName: 'rotateSigningKey';
  type: 'action';
  unsanitizedApiName: 'rotate-signing-key';
  osdkMetadata: typeof $osdkMetadata;
}

export const rotateSigningKey: rotateSigningKey = {
  apiName: 'rotateSigningKey',
  type: 'action',
  unsanitizedApiName: 'rotate-signing-key',
  osdkMetadata: $osdkMetadata,
};
