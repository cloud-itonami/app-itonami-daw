import type { PropertyDef as $PropertyDef } from '@osdk/client';
import { $osdkMetadata } from '../../OntologyMetadata.js';
import type { $ExpectedClientVersion } from '../../OntologyMetadata.js';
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

export namespace StructuralStylePreset {
  export type PropertyKeys =
    | 'bpmMax'
    | 'bpmMin'
    | 'canonicalTargetId'
    | 'createdAt'
    | 'defaultBpm'
    | 'egressPermitted'
    | 'entityId'
    | 'executionMode'
    | 'family'
    | 'generationPromptTemplate'
    | 'governanceStatus'
    | 'labelEn'
    | 'labelJa'
    | 'officialEndorsement'
    | 'ontologyVerificationState'
    | 'preferredCamelotKeys'
    | 'presetId'
    | 'repositoryAnchorId'
    | 'rightsStatus'
    | 'swingPercent'
    | 'timeSignature'
    | 'updatedAt'
    | 'usesCopyrightedSamplesOrMelodies'
    | 'validationDigest';

  export interface Links {
    readonly generationProposals: GenerationProposal.ObjectSet;
  }

  export interface Props {
    /**
     *   property status: active
     *
     *   display name: 'BpmMax'
     */
    readonly bpmMax: $PropType['double'] | undefined;
    /**
     *   property status: active
     *
     *   display name: 'BpmMin'
     */
    readonly bpmMin: $PropType['double'] | undefined;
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
     *   display name: 'DefaultBpm'
     */
    readonly defaultBpm: $PropType['double'] | undefined;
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
     *   display name: 'Family'
     */
    readonly family: $PropType['string'] | undefined;
    /**
     *   property status: active
     *
     *   display name: 'GenerationPromptTemplate'
     */
    readonly generationPromptTemplate: $PropType['string'] | undefined;
    /**
     *   property status: active
     *
     *   display name: 'GovernanceStatus'
     */
    readonly governanceStatus: $PropType['string'] | undefined;
    /**
     *   property status: active
     *
     *   display name: 'LabelEn'
     */
    readonly labelEn: $PropType['string'] | undefined;
    /**
     *   property status: active
     *
     *   display name: 'LabelJa'
     */
    readonly labelJa: $PropType['string'] | undefined;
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
     *   display name: 'PreferredCamelotKeys'
     */
    readonly preferredCamelotKeys: $PropType['string'] | undefined;
    /**
     *   property status: active
     *
     *   display name: 'PresetId'
     */
    readonly presetId: $PropType['string'] | undefined;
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
     *   display name: 'SwingPercent'
     */
    readonly swingPercent: $PropType['double'] | undefined;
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

  export interface ObjectSet extends $ObjectSet<StructuralStylePreset, StructuralStylePreset.ObjectSet> {}

  export type OsdkInstance<
    OPTIONS extends never | '$rid' = never,
    K extends keyof StructuralStylePreset.Props = keyof StructuralStylePreset.Props,
  > = $Osdk.Instance<StructuralStylePreset, OPTIONS, K>;

  /** @deprecated use OsdkInstance */
  export type OsdkObject<
    OPTIONS extends never | '$rid' = never,
    K extends keyof StructuralStylePreset.Props = keyof StructuralStylePreset.Props,
  > = OsdkInstance<OPTIONS, K>;
}

export interface StructuralStylePreset extends $ObjectTypeDefinition {
  osdkMetadata: typeof $osdkMetadata;
  type: 'object';
  apiName: 'StructuralStylePreset';
  primaryKeyApiName: 'entityId';
  primaryKeyType: 'string';
  __DefinitionMetadata?: {
    objectSet: StructuralStylePreset.ObjectSet;
    props: StructuralStylePreset.Props;
    linksType: StructuralStylePreset.Links;
    strictProps: StructuralStylePreset.StrictProps;
    requiredProps: 'entityId';
    apiName: 'StructuralStylePreset';
    description: 'An original, non-infringing procedural musical-structure preset (AWAI-5114 / JUN-1837).';
    displayName: 'Structural Style Preset';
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
    };
    pluralDisplayName: '';
    primaryKeyApiName: 'entityId';
    primaryKeyType: 'string';
    properties: {
      /**
       *   property status: active
       *
       *   display name: 'BpmMax'
       */
      bpmMax: $PropertyDef<'double', 'nullable', 'single'>;
      /**
       *   property status: active
       *
       *   display name: 'BpmMin'
       */
      bpmMin: $PropertyDef<'double', 'nullable', 'single'>;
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
       *   display name: 'DefaultBpm'
       */
      defaultBpm: $PropertyDef<'double', 'nullable', 'single'>;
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
       *   display name: 'Family'
       */
      family: $PropertyDef<'string', 'nullable', 'single'>;
      /**
       *   property status: active
       *
       *   display name: 'GenerationPromptTemplate'
       */
      generationPromptTemplate: $PropertyDef<'string', 'nullable', 'single'>;
      /**
       *   property status: active
       *
       *   display name: 'GovernanceStatus'
       */
      governanceStatus: $PropertyDef<'string', 'nullable', 'single'>;
      /**
       *   property status: active
       *
       *   display name: 'LabelEn'
       */
      labelEn: $PropertyDef<'string', 'nullable', 'single'>;
      /**
       *   property status: active
       *
       *   display name: 'LabelJa'
       */
      labelJa: $PropertyDef<'string', 'nullable', 'single'>;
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
       *   display name: 'PreferredCamelotKeys'
       */
      preferredCamelotKeys: $PropertyDef<'string', 'nullable', 'single'>;
      /**
       *   property status: active
       *
       *   display name: 'PresetId'
       */
      presetId: $PropertyDef<'string', 'nullable', 'single'>;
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
       *   display name: 'SwingPercent'
       */
      swingPercent: $PropertyDef<'double', 'nullable', 'single'>;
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
    rid: 'ri.StructuralStylePreset';
    status: 'ACTIVE';
    titleProperty: 'entityId';
    type: 'object';
    visibility: undefined;
  };
}

export const StructuralStylePreset = {
  type: 'object',
  apiName: 'StructuralStylePreset',
  osdkMetadata: $osdkMetadata,
  primaryKeyApiName: 'entityId',
  primaryKeyType: 'string',
  internalDoNotUseMetadata: {
    rid: 'ri.StructuralStylePreset',
  },
} satisfies StructuralStylePreset & { internalDoNotUseMetadata: { rid: string } } as StructuralStylePreset;
