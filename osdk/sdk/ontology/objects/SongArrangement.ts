import type { PropertyDef as $PropertyDef } from '@osdk/client';
import { $osdkMetadata } from '../../OntologyMetadata.js';
import type { $ExpectedClientVersion } from '../../OntologyMetadata.js';
import type { WorkspaceSession } from './WorkspaceSession.js';
import type { ArrangementScene } from './ArrangementScene.js';
import type { StemMixState } from './StemMixState.js';
import type { StepPatternOverride } from './StepPatternOverride.js';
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

export namespace SongArrangement {
  export type PropertyKeys =
    | 'arrangementName'
    | 'bpm'
    | 'canonicalTargetId'
    | 'createdAt'
    | 'egressPermitted'
    | 'entityId'
    | 'executionMode'
    | 'governanceStatus'
    | 'musicalKey'
    | 'officialEndorsement'
    | 'ontologyVerificationState'
    | 'rawAudioBytesSent'
    | 'repositoryAnchorId'
    | 'rightsStatus'
    | 'sceneCount'
    | 'seed'
    | 'swingPercent'
    | 'templateId'
    | 'totalBars'
    | 'updatedAt'
    | 'usesCopyrightedSamplesOrMelodies'
    | 'validationDigest'
    | 'workspaceSessionId';

  export interface Links {
    readonly scenes: ArrangementScene.ObjectSet;
    readonly stemMixStates: StemMixState.ObjectSet;
    readonly stepPatternOverrides: StepPatternOverride.ObjectSet;
    readonly workspaceSession: $SingleLinkAccessor<WorkspaceSession>;
  }

  export interface Props {
    /**
     *   property status: active
     *
     *   display name: 'ArrangementName'
     */
    readonly arrangementName: $PropType['string'] | undefined;
    /**
     *   property status: active
     *
     *   display name: 'Bpm'
     */
    readonly bpm: $PropType['double'] | undefined;
    /**
     *   property status: active
     *
     *   display name: 'CanonicalTargetId'
     */
    readonly canonicalTargetId: $PropType['string'] | undefined;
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
     *   display name: 'EntityId'
     */
    readonly entityId: $PropType['string'];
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
     *   display name: 'MusicalKey'
     */
    readonly musicalKey: $PropType['string'] | undefined;
    /**
     *   property status: active
     *
     *   display name: 'OfficialEndorsement'
     */
    readonly officialEndorsement: $PropType['boolean'] | undefined;
    /**
     *   property status: active
     *
     *   display name: 'OntologyVerificationState'
     */
    readonly ontologyVerificationState: $PropType['string'] | undefined;
    /**
     *   property status: active
     *
     *   display name: 'RawAudioBytesSent'
     */
    readonly rawAudioBytesSent: $PropType['integer'] | undefined;
    /**
     *   property status: active
     *
     *   display name: 'RepositoryAnchorId'
     */
    readonly repositoryAnchorId: $PropType['string'] | undefined;
    /**
     *   property status: active
     *
     *   display name: 'RightsStatus'
     */
    readonly rightsStatus: $PropType['string'] | undefined;
    /**
     *   property status: active
     *
     *   display name: 'SceneCount'
     */
    readonly sceneCount: $PropType['integer'] | undefined;
    /**
     *   property status: active
     *
     *   display name: 'Seed'
     */
    readonly seed: $PropType['integer'] | undefined;
    /**
     *   property status: active
     *
     *   display name: 'SwingPercent'
     */
    readonly swingPercent: $PropType['double'] | undefined;
    /**
     *   property status: active
     *
     *   display name: 'TemplateId'
     */
    readonly templateId: $PropType['string'] | undefined;
    /**
     *   property status: active
     *
     *   display name: 'TotalBars'
     */
    readonly totalBars: $PropType['integer'] | undefined;
    /**
     *   property status: active
     *
     *   display name: 'UpdatedAt'
     */
    readonly updatedAt: $PropType['timestamp'] | undefined;
    /**
     *   property status: active
     *
     *   display name: 'UsesCopyrightedSamplesOrMelodies'
     */
    readonly usesCopyrightedSamplesOrMelodies: $PropType['boolean'] | undefined;
    /**
     *   property status: active
     *
     *   display name: 'ValidationDigest'
     */
    readonly validationDigest: $PropType['string'] | undefined;
    /**
     *   property status: active
     *
     *   display name: 'WorkspaceSessionId'
     */
    readonly workspaceSessionId: $PropType['string'] | undefined;
  }
  export type StrictProps = Props;

  export interface ObjectSet extends $ObjectSet<SongArrangement, SongArrangement.ObjectSet> {}

  export type OsdkInstance<
    OPTIONS extends never | '$rid' = never,
    K extends keyof SongArrangement.Props = keyof SongArrangement.Props,
  > = $Osdk.Instance<SongArrangement, OPTIONS, K>;

  /** @deprecated use OsdkInstance */
  export type OsdkObject<
    OPTIONS extends never | '$rid' = never,
    K extends keyof SongArrangement.Props = keyof SongArrangement.Props,
  > = OsdkInstance<OPTIONS, K>;
}

export interface SongArrangement extends $ObjectTypeDefinition {
  osdkMetadata: typeof $osdkMetadata;
  type: 'object';
  apiName: 'SongArrangement';
  primaryKeyApiName: 'entityId';
  primaryKeyType: 'string';
  __DefinitionMetadata?: {
    objectSet: SongArrangement.ObjectSet;
    props: SongArrangement.Props;
    linksType: SongArrangement.Links;
    strictProps: SongArrangement.StrictProps;
    requiredProps: 'entityId';
    apiName: 'SongArrangement';
    description: 'A multi-section procedural song arrangement binding scenes, tempo, key, swing, and 5-stem mix state (AWAI-5129 / JUN-1837).';
    displayName: 'Song Arrangement';
    icon: {
      type: 'blueprint';
      color: '#2D72D2';
      name: 'cube';
    };
    implements: [];
    interfaceMap: {
      'gov.DomainGovernedArtifact': {};
    };
    inverseInterfaceMap: {
      'gov.DomainGovernedArtifact': {};
    };
    links: {
      scenes: $ObjectMetadata.Link<ArrangementScene, true>;
      stemMixStates: $ObjectMetadata.Link<StemMixState, true>;
      stepPatternOverrides: $ObjectMetadata.Link<StepPatternOverride, true>;
      workspaceSession: $ObjectMetadata.Link<WorkspaceSession, false>;
    };
    pluralDisplayName: '';
    primaryKeyApiName: 'entityId';
    primaryKeyType: 'string';
    properties: {
      /**
       *   property status: active
       *
       *   display name: 'ArrangementName'
       */
      arrangementName: $PropertyDef<'string', 'nullable', 'single'>;
      /**
       *   property status: active
       *
       *   display name: 'Bpm'
       */
      bpm: $PropertyDef<'double', 'nullable', 'single'>;
      /**
       *   property status: active
       *
       *   display name: 'CanonicalTargetId'
       */
      canonicalTargetId: $PropertyDef<'string', 'nullable', 'single'>;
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
       *   display name: 'EntityId'
       */
      entityId: $PropertyDef<'string', 'non-nullable', 'single'>;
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
       *   display name: 'MusicalKey'
       */
      musicalKey: $PropertyDef<'string', 'nullable', 'single'>;
      /**
       *   property status: active
       *
       *   display name: 'OfficialEndorsement'
       */
      officialEndorsement: $PropertyDef<'boolean', 'nullable', 'single'>;
      /**
       *   property status: active
       *
       *   display name: 'OntologyVerificationState'
       */
      ontologyVerificationState: $PropertyDef<'string', 'nullable', 'single'>;
      /**
       *   property status: active
       *
       *   display name: 'RawAudioBytesSent'
       */
      rawAudioBytesSent: $PropertyDef<'integer', 'nullable', 'single'>;
      /**
       *   property status: active
       *
       *   display name: 'RepositoryAnchorId'
       */
      repositoryAnchorId: $PropertyDef<'string', 'nullable', 'single'>;
      /**
       *   property status: active
       *
       *   display name: 'RightsStatus'
       */
      rightsStatus: $PropertyDef<'string', 'nullable', 'single'>;
      /**
       *   property status: active
       *
       *   display name: 'SceneCount'
       */
      sceneCount: $PropertyDef<'integer', 'nullable', 'single'>;
      /**
       *   property status: active
       *
       *   display name: 'Seed'
       */
      seed: $PropertyDef<'integer', 'nullable', 'single'>;
      /**
       *   property status: active
       *
       *   display name: 'SwingPercent'
       */
      swingPercent: $PropertyDef<'double', 'nullable', 'single'>;
      /**
       *   property status: active
       *
       *   display name: 'TemplateId'
       */
      templateId: $PropertyDef<'string', 'nullable', 'single'>;
      /**
       *   property status: active
       *
       *   display name: 'TotalBars'
       */
      totalBars: $PropertyDef<'integer', 'nullable', 'single'>;
      /**
       *   property status: active
       *
       *   display name: 'UpdatedAt'
       */
      updatedAt: $PropertyDef<'timestamp', 'nullable', 'single'>;
      /**
       *   property status: active
       *
       *   display name: 'UsesCopyrightedSamplesOrMelodies'
       */
      usesCopyrightedSamplesOrMelodies: $PropertyDef<'boolean', 'nullable', 'single'>;
      /**
       *   property status: active
       *
       *   display name: 'ValidationDigest'
       */
      validationDigest: $PropertyDef<'string', 'nullable', 'single'>;
      /**
       *   property status: active
       *
       *   display name: 'WorkspaceSessionId'
       */
      workspaceSessionId: $PropertyDef<'string', 'nullable', 'single'>;
    };
    rid: 'ri.SongArrangement';
    status: 'ACTIVE';
    titleProperty: 'entityId';
    type: 'object';
    visibility: undefined;
  };
}

export const SongArrangement = {
  type: 'object',
  apiName: 'SongArrangement',
  osdkMetadata: $osdkMetadata,
  primaryKeyApiName: 'entityId',
  primaryKeyType: 'string',
  internalDoNotUseMetadata: {
    rid: 'ri.SongArrangement',
  },
} satisfies SongArrangement & { internalDoNotUseMetadata: { rid: string } } as SongArrangement;
