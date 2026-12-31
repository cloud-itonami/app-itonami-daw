import type {
  ActionDefinition,
  ActionMetadata,
  ActionParam,
  ActionReturnTypeForOptions,
  ApplyActionOptions,
  ApplyBatchActionOptions,
} from '@osdk/client';
import { $osdkMetadata } from '../../OntologyMetadata.js';

export namespace planDeckTransition {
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
    crossfadeCurve: {
      displayName: 'CrossfadeCurve';
      multiplicity: false;
      nullable: false;
      type: 'string';
    };
    crossfadeSec: {
      displayName: 'CrossfadeSec';
      multiplicity: false;
      nullable: false;
      type: 'double';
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
    epistemicStatus: {
      displayName: 'EpistemicStatus';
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
    filterCutoffHz: {
      displayName: 'FilterCutoffHz';
      multiplicity: false;
      nullable: false;
      type: 'double';
    };
    governanceStatus: {
      displayName: 'GovernanceStatus';
      multiplicity: false;
      nullable: false;
      type: 'string';
    };
    loopBars: {
      displayName: 'LoopBars';
      multiplicity: false;
      nullable: false;
      type: 'integer';
    };
    ontologyVerificationState: {
      displayName: 'OntologyVerificationState';
      multiplicity: false;
      nullable: true;
      type: 'string';
    };
    playbackRate: {
      displayName: 'PlaybackRate';
      multiplicity: false;
      nullable: false;
      type: 'double';
    };
    proposalId: {
      displayName: 'ProposalId';
      multiplicity: false;
      nullable: false;
      type: 'string';
    };
    rawAudioBytesSent: {
      displayName: 'RawAudioBytesSent';
      multiplicity: false;
      nullable: false;
      type: 'integer';
    };
    repositoryAnchorId: {
      displayName: 'RepositoryAnchorId';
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
   * Creates a bounded equal-power 2-deck DJ transition plan for a generation proposal.
   */
  export interface Params {
    readonly canonicalTargetId?: ActionParam.PrimitiveType<'string'> | null;

    readonly createdAt: ActionParam.PrimitiveType<'timestamp'>;

    readonly crossfadeCurve: ActionParam.PrimitiveType<'string'>;

    readonly crossfadeSec: ActionParam.PrimitiveType<'double'>;

    readonly egressPermitted: ActionParam.PrimitiveType<'boolean'>;

    readonly entityId: ActionParam.PrimitiveType<'string'>;

    readonly epistemicStatus: ActionParam.PrimitiveType<'string'>;

    readonly executionMode: ActionParam.PrimitiveType<'string'>;

    readonly filterCutoffHz: ActionParam.PrimitiveType<'double'>;

    readonly governanceStatus: ActionParam.PrimitiveType<'string'>;

    readonly loopBars: ActionParam.PrimitiveType<'integer'>;

    readonly ontologyVerificationState?: ActionParam.PrimitiveType<'string'> | null;

    readonly playbackRate: ActionParam.PrimitiveType<'double'>;

    readonly proposalId: ActionParam.PrimitiveType<'string'>;

    readonly rawAudioBytesSent: ActionParam.PrimitiveType<'integer'>;

    readonly repositoryAnchorId?: ActionParam.PrimitiveType<'string'> | null;

    readonly updatedAt?: ActionParam.PrimitiveType<'timestamp'> | null;

    readonly validationDigest: ActionParam.PrimitiveType<'string'>;
  }

  // Represents a fqn of the action
  export interface Signatures {
    /**
     * Creates a bounded equal-power 2-deck DJ transition plan for a generation proposal.
     */
    applyAction<OP extends ApplyActionOptions>(
      args: planDeckTransition.Params,
      options?: OP,
    ): Promise<ActionReturnTypeForOptions<OP>>;

    batchApplyAction<OP extends ApplyBatchActionOptions>(
      args: ReadonlyArray<planDeckTransition.Params>,
      options?: OP,
    ): Promise<ActionReturnTypeForOptions<OP>>;
  }
}

/**
 * Creates a bounded equal-power 2-deck DJ transition plan for a generation proposal.
 *
 * **Note on null values:** _For optional parameters, explicitly providing a null value instead of undefined
 * can change the behavior of the applied action. If prefills are configured, null prevents them
 * from being applied. If a parameter modifies an object's property, null will clear the data from
 * the object, whereas undefined would not modify that property._
 * @param {ActionParam.PrimitiveType<"string">} [canonicalTargetId]
 * @param {ActionParam.PrimitiveType<"timestamp">} createdAt
 * @param {ActionParam.PrimitiveType<"string">} crossfadeCurve
 * @param {ActionParam.PrimitiveType<"double">} crossfadeSec
 * @param {ActionParam.PrimitiveType<"boolean">} egressPermitted
 * @param {ActionParam.PrimitiveType<"string">} entityId
 * @param {ActionParam.PrimitiveType<"string">} epistemicStatus
 * @param {ActionParam.PrimitiveType<"string">} executionMode
 * @param {ActionParam.PrimitiveType<"double">} filterCutoffHz
 * @param {ActionParam.PrimitiveType<"string">} governanceStatus
 * @param {ActionParam.PrimitiveType<"integer">} loopBars
 * @param {ActionParam.PrimitiveType<"string">} [ontologyVerificationState]
 * @param {ActionParam.PrimitiveType<"double">} playbackRate
 * @param {ActionParam.PrimitiveType<"string">} proposalId
 * @param {ActionParam.PrimitiveType<"integer">} rawAudioBytesSent
 * @param {ActionParam.PrimitiveType<"string">} [repositoryAnchorId]
 * @param {ActionParam.PrimitiveType<"timestamp">} [updatedAt]
 * @param {ActionParam.PrimitiveType<"string">} validationDigest
 */
export interface planDeckTransition extends ActionDefinition<planDeckTransition.Signatures> {
  __DefinitionMetadata?: {
    apiName: 'planDeckTransition';
    description: 'Creates a bounded equal-power 2-deck DJ transition plan for a generation proposal.';
    displayName: 'Plan Deck Transition';
    modifiedEntities: {
      DeckTransitionPlan: {
        created: true;
        modified: false;
      };
    };
    parameters: planDeckTransition.ParamsDefinition;
    rid: 'ri.action.plan-deck-transition';
    status: 'ACTIVE';
    type: 'action';
    unsanitizedApiName: 'plan-deck-transition';

    signatures: planDeckTransition.Signatures;
  };
  apiName: 'planDeckTransition';
  type: 'action';
  unsanitizedApiName: 'plan-deck-transition';
  osdkMetadata: typeof $osdkMetadata;
}

export const planDeckTransition: planDeckTransition = {
  apiName: 'planDeckTransition',
  type: 'action',
  unsanitizedApiName: 'plan-deck-transition',
  osdkMetadata: $osdkMetadata,
};
