import type { PropertyDef as $PropertyDef } from '@osdk/client';
import { $osdkMetadata } from '../../OntologyMetadata.js';
import type { $ExpectedClientVersion } from '../../OntologyMetadata.js';
import type { ListeningSession } from './ListeningSession.js';
import type { GenerationProposal } from './GenerationProposal.js';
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

export namespace AudioFeatureSnapshot {
  export type PropertyKeys =
    | 'bandHighRatio'
    | 'bandLowRatio'
    | 'bandMidRatio'
    | 'bpmConfidence'
    | 'bpmStatus'
    | 'canonicalTargetId'
    | 'createdAt'
    | 'egressPermitted'
    | 'entityId'
    | 'estimatedBpm'
    | 'estimatedKey'
    | 'executionMode'
    | 'governanceStatus'
    | 'keyConfidence'
    | 'keyStatus'
    | 'listeningSessionId'
    | 'observedAt'
    | 'onsetDensity'
    | 'ontologyVerificationState'
    | 'rawAudioBytesSent'
    | 'repositoryAnchorId'
    | 'rmsDbfs'
    | 'rmsLinear'
    | 'spectralCentroidHz'
    | 'updatedAt'
    | 'validationDigest';

  export interface Links {
    readonly generationProposals: GenerationProposal.ObjectSet;
    readonly listeningSession: $SingleLinkAccessor<ListeningSession>;
  }

  export interface Props {
    /**
     *   property status: active
     *
     *   display name: 'BandHighRatio'
     */
    readonly bandHighRatio: $PropType['double'] | undefined;
    /**
     *   property status: active
     *
     *   display name: 'BandLowRatio'
     */
    readonly bandLowRatio: $PropType['double'] | undefined;
    /**
     *   property status: active
     *
     *   display name: 'BandMidRatio'
     */
    readonly bandMidRatio: $PropType['double'] | undefined;
    /**
     *   property status: active
     *
     *   display name: 'BpmConfidence'
     */
    readonly bpmConfidence: $PropType['double'] | undefined;
    /**
     *   property status: active
     *
     *   display name: 'BpmStatus'
     */
    readonly bpmStatus: $PropType['string'] | undefined;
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
     *   display name: 'EstimatedBpm'
     */
    readonly estimatedBpm: $PropType['double'] | undefined;
    /**
     *   property status: active
     *
     *   display name: 'EstimatedKey'
     */
    readonly estimatedKey: $PropType['string'] | undefined;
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
     *   display name: 'KeyConfidence'
     */
    readonly keyConfidence: $PropType['double'] | undefined;
    /**
     *   property status: active
     *
     *   display name: 'KeyStatus'
     */
    readonly keyStatus: $PropType['string'] | undefined;
    /**
     *   property status: active
     *
     *   display name: 'ListeningSessionId'
     */
    readonly listeningSessionId: $PropType['string'] | undefined;
    /**
     *   property status: active
     *
     *   display name: 'ObservedAt'
     */
    readonly observedAt: $PropType['timestamp'] | undefined;
    /**
     *   property status: active
     *
     *   display name: 'OnsetDensity'
     */
    readonly onsetDensity: $PropType['double'] | undefined;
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
     *   display name: 'RmsDbfs'
     */
    readonly rmsDbfs: $PropType['double'] | undefined;
    /**
     *   property status: active
     *
     *   display name: 'RmsLinear'
     */
    readonly rmsLinear: $PropType['double'] | undefined;
    /**
     *   property status: active
     *
     *   display name: 'SpectralCentroidHz'
     */
    readonly spectralCentroidHz: $PropType['double'] | undefined;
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

  export interface ObjectSet extends $ObjectSet<AudioFeatureSnapshot, AudioFeatureSnapshot.ObjectSet> {}

  export type OsdkInstance<
    OPTIONS extends never | '$rid' = never,
    K extends keyof AudioFeatureSnapshot.Props = keyof AudioFeatureSnapshot.Props,
  > = $Osdk.Instance<AudioFeatureSnapshot, OPTIONS, K>;

  /** @deprecated use OsdkInstance */
  export type OsdkObject<
    OPTIONS extends never | '$rid' = never,
    K extends keyof AudioFeatureSnapshot.Props = keyof AudioFeatureSnapshot.Props,
  > = OsdkInstance<OPTIONS, K>;
}

export interface AudioFeatureSnapshot extends $ObjectTypeDefinition {
  osdkMetadata: typeof $osdkMetadata;
  type: 'object';
  apiName: 'AudioFeatureSnapshot';
  primaryKeyApiName: 'entityId';
  primaryKeyType: 'string';
  __DefinitionMetadata?: {
    objectSet: AudioFeatureSnapshot.ObjectSet;
    props: AudioFeatureSnapshot.Props;
    linksType: AudioFeatureSnapshot.Links;
    strictProps: AudioFeatureSnapshot.StrictProps;
    requiredProps: 'entityId';
    apiName: 'AudioFeatureSnapshot';
    description: 'Derived local acoustic features extracted from a listening session without storing or transmitting raw audio.';
    displayName: 'Audio Feature Snapshot';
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
      generationProposals: $ObjectMetadata.Link<GenerationProposal, true>;
      listeningSession: $ObjectMetadata.Link<ListeningSession, false>;
    };
    pluralDisplayName: '';
    primaryKeyApiName: 'entityId';
    primaryKeyType: 'string';
    properties: {
      /**
       *   property status: active
       *
       *   display name: 'BandHighRatio'
       */
      bandHighRatio: $PropertyDef<'double', 'nullable', 'single'>;
      /**
       *   property status: active
       *
       *   display name: 'BandLowRatio'
       */
      bandLowRatio: $PropertyDef<'double', 'nullable', 'single'>;
      /**
       *   property status: active
       *
       *   display name: 'BandMidRatio'
       */
      bandMidRatio: $PropertyDef<'double', 'nullable', 'single'>;
      /**
       *   property status: active
       *
       *   display name: 'BpmConfidence'
       */
      bpmConfidence: $PropertyDef<'double', 'nullable', 'single'>;
      /**
       *   property status: active
       *
       *   display name: 'BpmStatus'
       */
      bpmStatus: $PropertyDef<'string', 'nullable', 'single'>;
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
       *   display name: 'EstimatedBpm'
       */
      estimatedBpm: $PropertyDef<'double', 'nullable', 'single'>;
      /**
       *   property status: active
       *
       *   display name: 'EstimatedKey'
       */
      estimatedKey: $PropertyDef<'string', 'nullable', 'single'>;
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
       *   display name: 'KeyConfidence'
       */
      keyConfidence: $PropertyDef<'double', 'nullable', 'single'>;
      /**
       *   property status: active
       *
       *   display name: 'KeyStatus'
       */
      keyStatus: $PropertyDef<'string', 'nullable', 'single'>;
      /**
       *   property status: active
       *
       *   display name: 'ListeningSessionId'
       */
      listeningSessionId: $PropertyDef<'string', 'nullable', 'single'>;
      /**
       *   property status: active
       *
       *   display name: 'ObservedAt'
       */
      observedAt: $PropertyDef<'timestamp', 'nullable', 'single'>;
      /**
       *   property status: active
       *
       *   display name: 'OnsetDensity'
       */
      onsetDensity: $PropertyDef<'double', 'nullable', 'single'>;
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
       *   display name: 'RmsDbfs'
       */
      rmsDbfs: $PropertyDef<'double', 'nullable', 'single'>;
      /**
       *   property status: active
       *
       *   display name: 'RmsLinear'
       */
      rmsLinear: $PropertyDef<'double', 'nullable', 'single'>;
      /**
       *   property status: active
       *
       *   display name: 'SpectralCentroidHz'
       */
      spectralCentroidHz: $PropertyDef<'double', 'nullable', 'single'>;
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
    rid: 'ri.AudioFeatureSnapshot';
    status: 'ACTIVE';
    titleProperty: 'entityId';
    type: 'object';
    visibility: undefined;
  };
}

export const AudioFeatureSnapshot = {
  type: 'object',
  apiName: 'AudioFeatureSnapshot',
  osdkMetadata: $osdkMetadata,
  primaryKeyApiName: 'entityId',
  primaryKeyType: 'string',
  internalDoNotUseMetadata: {
    rid: 'ri.AudioFeatureSnapshot',
  },
} satisfies AudioFeatureSnapshot & { internalDoNotUseMetadata: { rid: string } } as AudioFeatureSnapshot;
