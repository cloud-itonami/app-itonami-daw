import type { PropertyDef as $PropertyDef } from '@osdk/client';
import { $osdkMetadata } from '../../OntologyMetadata.js';
import type { $ExpectedClientVersion } from '../../OntologyMetadata.js';
import type { AudioFeatureSnapshot } from './AudioFeatureSnapshot.js';
import type { DeckTransitionPlan } from './DeckTransitionPlan.js';
import type { StructuralStylePreset } from './StructuralStylePreset.js';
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

export namespace GenerationProposal {
  export type PropertyKeys =
    | 'bars'
    | 'bpm'
    | 'canonicalTargetId'
    | 'createdAt'
    | 'durationSec'
    | 'egressMode'
    | 'egressPermitted'
    | 'energy'
    | 'entityId'
    | 'epistemicStatus'
    | 'executionMode'
    | 'featureSnapshotId'
    | 'governanceStatus'
    | 'model'
    | 'musicalKey'
    | 'officialEndorsement'
    | 'ontologyVerificationState'
    | 'rawAudioBytesSent'
    | 'repositoryAnchorId'
    | 'rightsStatus'
    | 'section'
    | 'seed'
    | 'stylePresetId'
    | 'stylePrompt'
    | 'swingPercent'
    | 'targetDeck'
    | 'timeSignature'
    | 'updatedAt'
    | 'usesCopyrightedSamplesOrMelodies'
    | 'validationDigest';

  export interface Links {
    readonly deckTransitionPlans: DeckTransitionPlan.ObjectSet;
    readonly featureSnapshot: $SingleLinkAccessor<AudioFeatureSnapshot>;
    readonly structuralStylePreset: $SingleLinkAccessor<StructuralStylePreset>;
  }

  export interface Props {
    /**
     *   property status: active
     *
     *   display name: 'Bars'
     */
    readonly bars: $PropType['integer'] | undefined;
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
     *   display name: 'DurationSec'
     */
    readonly durationSec: $PropType['integer'] | undefined;
    /**
     *   property status: active
     *
     *   display name: 'EgressMode'
     */
    readonly egressMode: $PropType['string'] | undefined;
    /**
     *   property status: active
     *
     *   display name: 'EgressPermitted'
     */
    readonly egressPermitted: $PropType['boolean'] | undefined;
    /**
     *   property status: active
     *
     *   display name: 'Energy'
     */
    readonly energy: $PropType['double'] | undefined;
    /**
     *   property status: active
     *
     *   display name: 'EntityId'
     */
    readonly entityId: $PropType['string'];
    /**
     *   property status: active
     *
     *   display name: 'EpistemicStatus'
     */
    readonly epistemicStatus: $PropType['string'] | undefined;
    /**
     *   property status: active
     *
     *   display name: 'ExecutionMode'
     */
    readonly executionMode: $PropType['string'] | undefined;
    /**
     *   property status: active
     *
     *   display name: 'FeatureSnapshotId'
     */
    readonly featureSnapshotId: $PropType['string'] | undefined;
    /**
     *   property status: active
     *
     *   display name: 'GovernanceStatus'
     */
    readonly governanceStatus: $PropType['string'] | undefined;
    /**
     *   property status: active
     *
     *   display name: 'Model'
     */
    readonly model: $PropType['string'] | undefined;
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
     *   display name: 'Section'
     */
    readonly section: $PropType['string'] | undefined;
    /**
     *   property status: active
     *
     *   display name: 'Seed'
     */
    readonly seed: $PropType['integer'] | undefined;
    /**
     *   property status: active
     *
     *   display name: 'StylePresetId'
     */
    readonly stylePresetId: $PropType['string'] | undefined;
    /**
     *   property status: active
     *
     *   display name: 'StylePrompt'
     */
    readonly stylePrompt: $PropType['string'] | undefined;
    /**
     *   property status: active
     *
     *   display name: 'SwingPercent'
     */
    readonly swingPercent: $PropType['double'] | undefined;
    /**
     *   property status: active
     *
     *   display name: 'TargetDeck'
     */
    readonly targetDeck: $PropType['string'] | undefined;
    /**
     *   property status: active
     *
     *   display name: 'TimeSignature'
     */
    readonly timeSignature: $PropType['string'] | undefined;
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
  }
  export type StrictProps = Props;

  export interface ObjectSet extends $ObjectSet<GenerationProposal, GenerationProposal.ObjectSet> {}

  export type OsdkInstance<
    OPTIONS extends never | '$rid' = never,
    K extends keyof GenerationProposal.Props = keyof GenerationProposal.Props,
  > = $Osdk.Instance<GenerationProposal, OPTIONS, K>;

  /** @deprecated use OsdkInstance */
  export type OsdkObject<
    OPTIONS extends never | '$rid' = never,
    K extends keyof GenerationProposal.Props = keyof GenerationProposal.Props,
  > = OsdkInstance<OPTIONS, K>;
}

export interface GenerationProposal extends $ObjectTypeDefinition {
  osdkMetadata: typeof $osdkMetadata;
  type: 'object';
  apiName: 'GenerationProposal';
  primaryKeyApiName: 'entityId';
  primaryKeyType: 'string';
  __DefinitionMetadata?: {
    objectSet: GenerationProposal.ObjectSet;
    props: GenerationProposal.Props;
    linksType: GenerationProposal.Links;
    strictProps: GenerationProposal.StrictProps;
    requiredProps: 'entityId';
    apiName: 'GenerationProposal';
    description: 'A Green-Cross-safe, artist-free music generation proposal derived from local acoustic features.';
    displayName: 'Generation Proposal';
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
      deckTransitionPlans: $ObjectMetadata.Link<DeckTransitionPlan, true>;
      featureSnapshot: $ObjectMetadata.Link<AudioFeatureSnapshot, false>;
      structuralStylePreset: $ObjectMetadata.Link<StructuralStylePreset, false>;
    };
    pluralDisplayName: '';
    primaryKeyApiName: 'entityId';
    primaryKeyType: 'string';
    properties: {
      /**
       *   property status: active
       *
       *   display name: 'Bars'
       */
      bars: $PropertyDef<'integer', 'nullable', 'single'>;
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
       *   display name: 'DurationSec'
       */
      durationSec: $PropertyDef<'integer', 'nullable', 'single'>;
      /**
       *   property status: active
       *
       *   display name: 'EgressMode'
       */
      egressMode: $PropertyDef<'string', 'nullable', 'single'>;
      /**
       *   property status: active
       *
       *   display name: 'EgressPermitted'
       */
      egressPermitted: $PropertyDef<'boolean', 'nullable', 'single'>;
      /**
       *   property status: active
       *
       *   display name: 'Energy'
       */
      energy: $PropertyDef<'double', 'nullable', 'single'>;
      /**
       *   property status: active
       *
       *   display name: 'EntityId'
       */
      entityId: $PropertyDef<'string', 'non-nullable', 'single'>;
      /**
       *   property status: active
       *
       *   display name: 'EpistemicStatus'
       */
      epistemicStatus: $PropertyDef<'string', 'nullable', 'single'>;
      /**
       *   property status: active
       *
       *   display name: 'ExecutionMode'
       */
      executionMode: $PropertyDef<'string', 'nullable', 'single'>;
      /**
       *   property status: active
       *
       *   display name: 'FeatureSnapshotId'
       */
      featureSnapshotId: $PropertyDef<'string', 'nullable', 'single'>;
      /**
       *   property status: active
       *
       *   display name: 'GovernanceStatus'
       */
      governanceStatus: $PropertyDef<'string', 'nullable', 'single'>;
      /**
       *   property status: active
       *
       *   display name: 'Model'
       */
      model: $PropertyDef<'string', 'nullable', 'single'>;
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
       *   display name: 'Section'
       */
      section: $PropertyDef<'string', 'nullable', 'single'>;
      /**
       *   property status: active
       *
       *   display name: 'Seed'
       */
      seed: $PropertyDef<'integer', 'nullable', 'single'>;
      /**
       *   property status: active
       *
       *   display name: 'StylePresetId'
       */
      stylePresetId: $PropertyDef<'string', 'nullable', 'single'>;
      /**
       *   property status: active
       *
       *   display name: 'StylePrompt'
       */
      stylePrompt: $PropertyDef<'string', 'nullable', 'single'>;
      /**
       *   property status: active
       *
       *   display name: 'SwingPercent'
       */
      swingPercent: $PropertyDef<'double', 'nullable', 'single'>;
      /**
       *   property status: active
       *
       *   display name: 'TargetDeck'
       */
      targetDeck: $PropertyDef<'string', 'nullable', 'single'>;
      /**
       *   property status: active
       *
       *   display name: 'TimeSignature'
       */
      timeSignature: $PropertyDef<'string', 'nullable', 'single'>;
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
    };
    rid: 'ri.GenerationProposal';
    status: 'ACTIVE';
    titleProperty: 'entityId';
    type: 'object';
    visibility: undefined;
  };
}

export const GenerationProposal = {
  type: 'object',
  apiName: 'GenerationProposal',
  osdkMetadata: $osdkMetadata,
  primaryKeyApiName: 'entityId',
  primaryKeyType: 'string',
  internalDoNotUseMetadata: {
    rid: 'ri.GenerationProposal',
  },
} satisfies GenerationProposal & { internalDoNotUseMetadata: { rid: string } } as GenerationProposal;
