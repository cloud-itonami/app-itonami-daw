import type { PropertyDef as $PropertyDef } from '@osdk/client';
import { $osdkMetadata } from '../../OntologyMetadata.js';
import type { $ExpectedClientVersion } from '../../OntologyMetadata.js';
import type { PublisherTrustRecord } from './PublisherTrustRecord.js';
import type {
  PropertyKeys as $PropertyKeys,
  ObjectTypeDefinition as $ObjectTypeDefinition,
  ObjectMetadata as $ObjectMetadata,
} from '@osdk/client';
import type {
  ObjectSet as $ObjectSet,
  Osdk as $Osdk,
  OsdkObject as $OsdkObject,
  PropertyValueWireToClient as $PropType,
  SingleLinkAccessor as $SingleLinkAccessor,
} from '@osdk/client';

export namespace KeyRotationRecord {
  export type PropertyKeys =
    | 'createdAt'
    | 'egressPermitted'
    | 'executionMode'
    | 'governanceStatus'
    | 'newFingerprint'
    | 'previousFingerprint'
    | 'rotatedAt'
    | 'rotationId'
    | 'updatedAt'
    | 'validationDigest';

  export interface Links {
    readonly rotationHistory: PublisherTrustRecord.ObjectSet;
  }

  export interface Props {
    /**
     *   property status: active
     *
     *   display name: 'CreatedAt'
     */
    readonly createdAt: $PropType['timestamp'] | undefined;
    /**
     *   property status: active
     *
     *   display name: 'EgressPermitted'
     */
    readonly egressPermitted: $PropType['boolean'] | undefined;
    /**
     *   property status: active
     *
     *   display name: 'ExecutionMode'
     */
    readonly executionMode: $PropType['string'] | undefined;
    /**
     *   property status: active
     *
     *   display name: 'GovernanceStatus'
     */
    readonly governanceStatus: $PropType['string'] | undefined;
    /**
     *   property status: active
     *
     *   display name: 'NewFingerprint'
     */
    readonly newFingerprint: $PropType['string'] | undefined;
    /**
     *   property status: active
     *
     *   display name: 'PreviousFingerprint'
     */
    readonly previousFingerprint: $PropType['string'] | undefined;
    /**
     *   property status: active
     *
     *   display name: 'RotatedAt'
     */
    readonly rotatedAt: $PropType['timestamp'] | undefined;
    /**
     *   property status: active
     *
     *   display name: 'RotationId'
     */
    readonly rotationId: $PropType['string'];
    /**
     *   property status: active
     *
     *   display name: 'UpdatedAt'
     */
    readonly updatedAt: $PropType['timestamp'] | undefined;
    /**
     *   property status: active
     *
     *   display name: 'ValidationDigest'
     */
    readonly validationDigest: $PropType['string'] | undefined;
  }
  export type StrictProps = Props;

  export interface ObjectSet extends $ObjectSet<KeyRotationRecord, KeyRotationRecord.ObjectSet> {}

  export type OsdkInstance<
    OPTIONS extends never | '$rid' = never,
    K extends keyof KeyRotationRecord.Props = keyof KeyRotationRecord.Props,
  > = $Osdk.Instance<KeyRotationRecord, OPTIONS, K>;

  /** @deprecated use OsdkInstance */
  export type OsdkObject<
    OPTIONS extends never | '$rid' = never,
    K extends keyof KeyRotationRecord.Props = keyof KeyRotationRecord.Props,
  > = OsdkInstance<OPTIONS, K>;
}

export interface KeyRotationRecord extends $ObjectTypeDefinition {
  osdkMetadata: typeof $osdkMetadata;
  type: 'object';
  apiName: 'KeyRotationRecord';
  primaryKeyApiName: 'rotationId';
  primaryKeyType: 'string';
  __DefinitionMetadata?: {
    objectSet: KeyRotationRecord.ObjectSet;
    props: KeyRotationRecord.Props;
    linksType: KeyRotationRecord.Links;
    strictProps: KeyRotationRecord.StrictProps;
    requiredProps: 'rotationId';
    apiName: 'KeyRotationRecord';
    description: 'A record of a compare-and-swap key rotation event for a trusted publisher, retaining retired fingerprints.';
    displayName: 'Key Rotation Record';
    icon: {
      type: 'blueprint';
      color: '#2D72D2';
      name: 'cube';
    };
    implements: [];
    interfaceMap: {
      DomainGovernedArtifact: {};
    };
    inverseInterfaceMap: {
      DomainGovernedArtifact: {};
    };
    links: {
      rotationHistory: $ObjectMetadata.Link<PublisherTrustRecord, true>;
    };
    pluralDisplayName: '';
    primaryKeyApiName: 'rotationId';
    primaryKeyType: 'string';
    properties: {
      /**
       *   property status: active
       *
       *   display name: 'CreatedAt'
       */
      createdAt: $PropertyDef<'timestamp', 'nullable', 'single'>;
      /**
       *   property status: active
       *
       *   display name: 'EgressPermitted'
       */
      egressPermitted: $PropertyDef<'boolean', 'nullable', 'single'>;
      /**
       *   property status: active
       *
       *   display name: 'ExecutionMode'
       */
      executionMode: $PropertyDef<'string', 'nullable', 'single'>;
      /**
       *   property status: active
       *
       *   display name: 'GovernanceStatus'
       */
      governanceStatus: $PropertyDef<'string', 'nullable', 'single'>;
      /**
       *   property status: active
       *
       *   display name: 'NewFingerprint'
       */
      newFingerprint: $PropertyDef<'string', 'nullable', 'single'>;
      /**
       *   property status: active
       *
       *   display name: 'PreviousFingerprint'
       */
      previousFingerprint: $PropertyDef<'string', 'nullable', 'single'>;
      /**
       *   property status: active
       *
       *   display name: 'RotatedAt'
       */
      rotatedAt: $PropertyDef<'timestamp', 'nullable', 'single'>;
      /**
       *   property status: active
       *
       *   display name: 'RotationId'
       */
      rotationId: $PropertyDef<'string', 'non-nullable', 'single'>;
      /**
       *   property status: active
       *
       *   display name: 'UpdatedAt'
       */
      updatedAt: $PropertyDef<'timestamp', 'nullable', 'single'>;
      /**
       *   property status: active
       *
       *   display name: 'ValidationDigest'
       */
      validationDigest: $PropertyDef<'string', 'nullable', 'single'>;
    };
    rid: 'ri.KeyRotationRecord';
    status: 'ACTIVE';
    titleProperty: 'rotationId';
    type: 'object';
    visibility: undefined;
  };
}

export const KeyRotationRecord = {
  type: 'object',
  apiName: 'KeyRotationRecord',
  osdkMetadata: $osdkMetadata,
  primaryKeyApiName: 'rotationId',
  primaryKeyType: 'string',
  internalDoNotUseMetadata: {
    rid: 'ri.KeyRotationRecord',
  },
} satisfies KeyRotationRecord & { internalDoNotUseMetadata: { rid: string } } as KeyRotationRecord;
