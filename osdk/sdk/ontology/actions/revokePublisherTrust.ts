import type {
  ActionDefinition,
  ActionMetadata,
  ActionParam,
  ActionReturnTypeForOptions,
  ApplyActionOptions,
  ApplyBatchActionOptions,
} from '@osdk/client';
import { $osdkMetadata } from '../../OntologyMetadata.js';

export namespace revokePublisherTrust {
  // Represents the definition of the parameters for the action
  export type ParamsDefinition = {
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
    isRevoked: {
      displayName: 'IsRevoked';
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
    publisherId: {
      displayName: 'PublisherId';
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
    revocationListIssuedAt: {
      displayName: 'RevocationListIssuedAt';
      multiplicity: false;
      nullable: true;
      type: 'timestamp';
    };
    revocationListNextUpdateAt: {
      displayName: 'RevocationListNextUpdateAt';
      multiplicity: false;
      nullable: true;
      type: 'timestamp';
    };
    signingKeyFingerprint: {
      displayName: 'SigningKeyFingerprint';
      multiplicity: false;
      nullable: false;
      type: 'string';
    };
    trustVersion: {
      displayName: 'TrustVersion';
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
   * Marks a publisher trust record as revoked, disables associated plugins, and records the revocation timestamp.
   */
  export interface Params {
    readonly canonicalTargetId?: ActionParam.PrimitiveType<'string'> | null;

    readonly createdAt: ActionParam.PrimitiveType<'timestamp'>;

    readonly egressPermitted: ActionParam.PrimitiveType<'boolean'>;

    readonly entityId: ActionParam.PrimitiveType<'string'>;

    readonly executionMode: ActionParam.PrimitiveType<'string'>;

    readonly governanceStatus: ActionParam.PrimitiveType<'string'>;

    readonly isRevoked?: ActionParam.PrimitiveType<'boolean'> | null;

    readonly ontologyVerificationState?: ActionParam.PrimitiveType<'string'> | null;

    readonly publisherId: ActionParam.PrimitiveType<'string'>;

    readonly repositoryAnchorId?: ActionParam.PrimitiveType<'string'> | null;

    readonly revocationListIssuedAt?: ActionParam.PrimitiveType<'timestamp'> | null;

    readonly revocationListNextUpdateAt?: ActionParam.PrimitiveType<'timestamp'> | null;

    readonly signingKeyFingerprint: ActionParam.PrimitiveType<'string'>;

    readonly trustVersion: ActionParam.PrimitiveType<'integer'>;

    readonly updatedAt?: ActionParam.PrimitiveType<'timestamp'> | null;

    readonly validationDigest: ActionParam.PrimitiveType<'string'>;
  }

  // Represents a fqn of the action
  export interface Signatures {
    /**
     * Marks a publisher trust record as revoked, disables associated plugins, and records the revocation timestamp.
     */
    applyAction<OP extends ApplyActionOptions>(
      args: revokePublisherTrust.Params,
      options?: OP,
    ): Promise<ActionReturnTypeForOptions<OP>>;

    batchApplyAction<OP extends ApplyBatchActionOptions>(
      args: ReadonlyArray<revokePublisherTrust.Params>,
      options?: OP,
    ): Promise<ActionReturnTypeForOptions<OP>>;
  }
}

/**
 * Marks a publisher trust record as revoked, disables associated plugins, and records the revocation timestamp.
 *
 * **Note on null values:** _For optional parameters, explicitly providing a null value instead of undefined
 * can change the behavior of the applied action. If prefills are configured, null prevents them
 * from being applied. If a parameter modifies an object's property, null will clear the data from
 * the object, whereas undefined would not modify that property._
 * @param {ActionParam.PrimitiveType<"string">} [canonicalTargetId]
 * @param {ActionParam.PrimitiveType<"timestamp">} createdAt
 * @param {ActionParam.PrimitiveType<"boolean">} egressPermitted
 * @param {ActionParam.PrimitiveType<"string">} entityId
 * @param {ActionParam.PrimitiveType<"string">} executionMode
 * @param {ActionParam.PrimitiveType<"string">} governanceStatus
 * @param {ActionParam.PrimitiveType<"boolean">} [isRevoked]
 * @param {ActionParam.PrimitiveType<"string">} [ontologyVerificationState]
 * @param {ActionParam.PrimitiveType<"string">} publisherId
 * @param {ActionParam.PrimitiveType<"string">} [repositoryAnchorId]
 * @param {ActionParam.PrimitiveType<"timestamp">} [revocationListIssuedAt]
 * @param {ActionParam.PrimitiveType<"timestamp">} [revocationListNextUpdateAt]
 * @param {ActionParam.PrimitiveType<"string">} signingKeyFingerprint
 * @param {ActionParam.PrimitiveType<"integer">} trustVersion
 * @param {ActionParam.PrimitiveType<"timestamp">} [updatedAt]
 * @param {ActionParam.PrimitiveType<"string">} validationDigest
 */
export interface revokePublisherTrust extends ActionDefinition<revokePublisherTrust.Signatures> {
  __DefinitionMetadata?: {
    apiName: 'revokePublisherTrust';
    description: 'Marks a publisher trust record as revoked, disables associated plugins, and records the revocation timestamp.';
    displayName: 'Revoke Publisher Trust';
    modifiedEntities: {
      PublisherTrustRecord: {
        created: true;
        modified: false;
      };
    };
    parameters: revokePublisherTrust.ParamsDefinition;
    rid: 'ri.action.revoke-publisher-trust';
    status: 'ACTIVE';
    type: 'action';
    unsanitizedApiName: 'revoke-publisher-trust';

    signatures: revokePublisherTrust.Signatures;
  };
  apiName: 'revokePublisherTrust';
  type: 'action';
  unsanitizedApiName: 'revoke-publisher-trust';
  osdkMetadata: typeof $osdkMetadata;
}

export const revokePublisherTrust: revokePublisherTrust = {
  apiName: 'revokePublisherTrust',
  type: 'action',
  unsanitizedApiName: 'revoke-publisher-trust',
  osdkMetadata: $osdkMetadata,
};
