import type { PropertyDef as $PropertyDef } from '@osdk/client';
import { $osdkMetadata } from '../../OntologyMetadata.js';
import type { $ExpectedClientVersion } from '../../OntologyMetadata.js';
import type { AudioObjectBed } from './AudioObjectBed.js';
import type { AssetSource } from './AssetSource.js';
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

export namespace WorkspaceSession {
  export type PropertyKeys =
    | 'activeRoute'
    | 'createdAt'
    | 'egressPermitted'
    | 'executionMode'
    | 'governanceStatus'
    | 'mediaState'
    | 'openedAt'
    | 'sessionId'
    | 'sourceId'
    | 'themeId'
    | 'updatedAt'
    | 'validationDigest';

  export interface Links {
    readonly activeBeds: AudioObjectBed.ObjectSet;
    readonly session: $SingleLinkAccessor<AssetSource>;
  }

  export interface Props {
    /**
     *   property status: active
     *
     *   display name: 'ActiveRoute'
     */
    readonly activeRoute: $PropType['string'] | undefined;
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
     *   display name: 'MediaState'
     */
    readonly mediaState: $PropType['string'] | undefined;
    /**
     *   property status: active
     *
     *   display name: 'OpenedAt'
     */
    readonly openedAt: $PropType['timestamp'] | undefined;
    /**
     *   property status: active
     *
     *   display name: 'SessionId'
     */
    readonly sessionId: $PropType['string'];
    /**
     *   property status: active
     *
     *   display name: 'SourceId'
     */
    readonly sourceId: $PropType['string'] | undefined;
    /**
     *   property status: active
     *
     *   display name: 'ThemeId'
     */
    readonly themeId: $PropType['string'] | undefined;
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

  export interface ObjectSet extends $ObjectSet<WorkspaceSession, WorkspaceSession.ObjectSet> {}

  export type OsdkInstance<
    OPTIONS extends never | '$rid' = never,
    K extends keyof WorkspaceSession.Props = keyof WorkspaceSession.Props,
  > = $Osdk.Instance<WorkspaceSession, OPTIONS, K>;

  /** @deprecated use OsdkInstance */
  export type OsdkObject<
    OPTIONS extends never | '$rid' = never,
    K extends keyof WorkspaceSession.Props = keyof WorkspaceSession.Props,
  > = OsdkInstance<OPTIONS, K>;
}

export interface WorkspaceSession extends $ObjectTypeDefinition {
  osdkMetadata: typeof $osdkMetadata;
  type: 'object';
  apiName: 'WorkspaceSession';
  primaryKeyApiName: 'sessionId';
  primaryKeyType: 'string';
  __DefinitionMetadata?: {
    objectSet: WorkspaceSession.ObjectSet;
    props: WorkspaceSession.Props;
    linksType: WorkspaceSession.Links;
    strictProps: WorkspaceSession.StrictProps;
    requiredProps: 'sessionId';
    apiName: 'WorkspaceSession';
    description: 'A single-screen workspace session tracking media/render state, active route, and theme configuration.';
    displayName: 'Workspace Session';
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
      activeBeds: $ObjectMetadata.Link<AudioObjectBed, true>;
      session: $ObjectMetadata.Link<AssetSource, false>;
    };
    pluralDisplayName: '';
    primaryKeyApiName: 'sessionId';
    primaryKeyType: 'string';
    properties: {
      /**
       *   property status: active
       *
       *   display name: 'ActiveRoute'
       */
      activeRoute: $PropertyDef<'string', 'nullable', 'single'>;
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
       *   display name: 'MediaState'
       */
      mediaState: $PropertyDef<'string', 'nullable', 'single'>;
      /**
       *   property status: active
       *
       *   display name: 'OpenedAt'
       */
      openedAt: $PropertyDef<'timestamp', 'nullable', 'single'>;
      /**
       *   property status: active
       *
       *   display name: 'SessionId'
       */
      sessionId: $PropertyDef<'string', 'non-nullable', 'single'>;
      /**
       *   property status: active
       *
       *   display name: 'SourceId'
       */
      sourceId: $PropertyDef<'string', 'nullable', 'single'>;
      /**
       *   property status: active
       *
       *   display name: 'ThemeId'
       */
      themeId: $PropertyDef<'string', 'nullable', 'single'>;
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
    rid: 'ri.WorkspaceSession';
    status: 'ACTIVE';
    titleProperty: 'sessionId';
    type: 'object';
    visibility: undefined;
  };
}

export const WorkspaceSession = {
  type: 'object',
  apiName: 'WorkspaceSession',
  osdkMetadata: $osdkMetadata,
  primaryKeyApiName: 'sessionId',
  primaryKeyType: 'string',
  internalDoNotUseMetadata: {
    rid: 'ri.WorkspaceSession',
  },
} satisfies WorkspaceSession & { internalDoNotUseMetadata: { rid: string } } as WorkspaceSession;
