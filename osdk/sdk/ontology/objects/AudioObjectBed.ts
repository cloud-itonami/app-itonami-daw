import type { PropertyDef as $PropertyDef } from '@osdk/client';
import { $osdkMetadata } from '../../OntologyMetadata.js';
import type { $ExpectedClientVersion } from '../../OntologyMetadata.js';
import type { WorkspaceSession } from './WorkspaceSession.js';
import type { PluginPackage } from './PluginPackage.js';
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

export namespace AudioObjectBed {
  export type PropertyKeys =
    | 'admMetadata'
    | 'bedFormat'
    | 'bedId'
    | 'createdAt'
    | 'egressPermitted'
    | 'executionMode'
    | 'governanceStatus'
    | 'normalizedCoordinates'
    | 'sessionId'
    | 'updatedAt'
    | 'validationDigest';

  export interface Links {
    readonly renderingPlugins: PluginPackage.ObjectSet;
    readonly session: $SingleLinkAccessor<WorkspaceSession>;
  }

  export interface Props {
    /**
     *   property status: active
     *
     *   display name: 'AdmMetadata'
     */
    readonly admMetadata: $PropType['string'] | undefined;
    /**
     *   property status: active
     *
     *   display name: 'BedFormat'
     */
    readonly bedFormat: $PropType['string'] | undefined;
    /**
     *   property status: active
     *
     *   display name: 'BedId'
     */
    readonly bedId: $PropType['string'];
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
     *   display name: 'NormalizedCoordinates'
     */
    readonly normalizedCoordinates: $PropType['string'] | undefined;
    /**
     *   property status: active
     *
     *   display name: 'SessionId'
     */
    readonly sessionId: $PropType['string'] | undefined;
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

  export interface ObjectSet extends $ObjectSet<AudioObjectBed, AudioObjectBed.ObjectSet> {}

  export type OsdkInstance<
    OPTIONS extends never | '$rid' = never,
    K extends keyof AudioObjectBed.Props = keyof AudioObjectBed.Props,
  > = $Osdk.Instance<AudioObjectBed, OPTIONS, K>;

  /** @deprecated use OsdkInstance */
  export type OsdkObject<
    OPTIONS extends never | '$rid' = never,
    K extends keyof AudioObjectBed.Props = keyof AudioObjectBed.Props,
  > = OsdkInstance<OPTIONS, K>;
}

export interface AudioObjectBed extends $ObjectTypeDefinition {
  osdkMetadata: typeof $osdkMetadata;
  type: 'object';
  apiName: 'AudioObjectBed';
  primaryKeyApiName: 'bedId';
  primaryKeyType: 'string';
  __DefinitionMetadata?: {
    objectSet: AudioObjectBed.ObjectSet;
    props: AudioObjectBed.Props;
    linksType: AudioObjectBed.Links;
    strictProps: AudioObjectBed.StrictProps;
    requiredProps: 'bedId';
    apiName: 'AudioObjectBed';
    description: 'A spatial audio bed configuration (stereo, 5.1, or 7.1.4) with normalized coordinates and ADM metadata per ITU-R BS.2076-3.';
    displayName: 'Audio Object Bed';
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
      renderingPlugins: $ObjectMetadata.Link<PluginPackage, true>;
      session: $ObjectMetadata.Link<WorkspaceSession, false>;
    };
    pluralDisplayName: '';
    primaryKeyApiName: 'bedId';
    primaryKeyType: 'string';
    properties: {
      /**
       *   property status: active
       *
       *   display name: 'AdmMetadata'
       */
      admMetadata: $PropertyDef<'string', 'nullable', 'single'>;
      /**
       *   property status: active
       *
       *   display name: 'BedFormat'
       */
      bedFormat: $PropertyDef<'string', 'nullable', 'single'>;
      /**
       *   property status: active
       *
       *   display name: 'BedId'
       */
      bedId: $PropertyDef<'string', 'non-nullable', 'single'>;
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
       *   display name: 'NormalizedCoordinates'
       */
      normalizedCoordinates: $PropertyDef<'string', 'nullable', 'single'>;
      /**
       *   property status: active
       *
       *   display name: 'SessionId'
       */
      sessionId: $PropertyDef<'string', 'nullable', 'single'>;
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
    rid: 'ri.AudioObjectBed';
    status: 'ACTIVE';
    titleProperty: 'bedId';
    type: 'object';
    visibility: undefined;
  };
}

export const AudioObjectBed = {
  type: 'object',
  apiName: 'AudioObjectBed',
  osdkMetadata: $osdkMetadata,
  primaryKeyApiName: 'bedId',
  primaryKeyType: 'string',
  internalDoNotUseMetadata: {
    rid: 'ri.AudioObjectBed',
  },
} satisfies AudioObjectBed & { internalDoNotUseMetadata: { rid: string } } as AudioObjectBed;
