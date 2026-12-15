import type {
  ActionDefinition,
  ActionMetadata,
  ActionParam,
  ActionReturnTypeForOptions,
  ApplyActionOptions,
  ApplyBatchActionOptions,
} from '@osdk/client';
import { $osdkMetadata } from '../../OntologyMetadata.js';

export namespace openWorkspaceSession {
  // Represents the definition of the parameters for the action
  export type ParamsDefinition = {
    activeRoute: {
      displayName: 'ActiveRoute';
      multiplicity: false;
      nullable: false;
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
    mediaState: {
      displayName: 'MediaState';
      multiplicity: false;
      nullable: false;
      type: 'string';
    };
    openedAt: {
      displayName: 'OpenedAt';
      multiplicity: false;
      nullable: true;
      type: 'timestamp';
    };
    sessionId: {
      displayName: 'SessionId';
      multiplicity: false;
      nullable: false;
      type: 'string';
    };
    sourceId: {
      displayName: 'SourceId';
      multiplicity: false;
      nullable: true;
      type: 'string';
    };
    themeId: {
      displayName: 'ThemeId';
      multiplicity: false;
      nullable: false;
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
   * Creates a new single-screen workspace session with independent media/render state and applies the selected theme.
   */
  export interface Params {
    readonly activeRoute: ActionParam.PrimitiveType<'string'>;

    readonly createdAt: ActionParam.PrimitiveType<'timestamp'>;

    readonly egressPermitted: ActionParam.PrimitiveType<'boolean'>;

    readonly executionMode: ActionParam.PrimitiveType<'string'>;

    readonly governanceStatus: ActionParam.PrimitiveType<'string'>;

    readonly mediaState: ActionParam.PrimitiveType<'string'>;

    readonly openedAt?: ActionParam.PrimitiveType<'timestamp'> | null;

    readonly sessionId: ActionParam.PrimitiveType<'string'>;

    readonly sourceId?: ActionParam.PrimitiveType<'string'> | null;

    readonly themeId: ActionParam.PrimitiveType<'string'>;

    readonly updatedAt?: ActionParam.PrimitiveType<'timestamp'> | null;

    readonly validationDigest: ActionParam.PrimitiveType<'string'>;
  }

  // Represents a fqn of the action
  export interface Signatures {
    /**
     * Creates a new single-screen workspace session with independent media/render state and applies the selected theme.
     */
    applyAction<OP extends ApplyActionOptions>(
      args: openWorkspaceSession.Params,
      options?: OP,
    ): Promise<ActionReturnTypeForOptions<OP>>;

    batchApplyAction<OP extends ApplyBatchActionOptions>(
      args: ReadonlyArray<openWorkspaceSession.Params>,
      options?: OP,
    ): Promise<ActionReturnTypeForOptions<OP>>;
  }
}

/**
 * Creates a new single-screen workspace session with independent media/render state and applies the selected theme.
 *
 * **Note on null values:** _For optional parameters, explicitly providing a null value instead of undefined
 * can change the behavior of the applied action. If prefills are configured, null prevents them
 * from being applied. If a parameter modifies an object's property, null will clear the data from
 * the object, whereas undefined would not modify that property._
 * @param {ActionParam.PrimitiveType<"string">} activeRoute
 * @param {ActionParam.PrimitiveType<"timestamp">} createdAt
 * @param {ActionParam.PrimitiveType<"boolean">} egressPermitted
 * @param {ActionParam.PrimitiveType<"string">} executionMode
 * @param {ActionParam.PrimitiveType<"string">} governanceStatus
 * @param {ActionParam.PrimitiveType<"string">} mediaState
 * @param {ActionParam.PrimitiveType<"timestamp">} [openedAt]
 * @param {ActionParam.PrimitiveType<"string">} sessionId
 * @param {ActionParam.PrimitiveType<"string">} [sourceId]
 * @param {ActionParam.PrimitiveType<"string">} themeId
 * @param {ActionParam.PrimitiveType<"timestamp">} [updatedAt]
 * @param {ActionParam.PrimitiveType<"string">} validationDigest
 */
export interface openWorkspaceSession extends ActionDefinition<openWorkspaceSession.Signatures> {
  __DefinitionMetadata?: {
    apiName: 'openWorkspaceSession';
    description: 'Creates a new single-screen workspace session with independent media/render state and applies the selected theme.';
    displayName: 'Open Workspace Session';
    modifiedEntities: {
      WorkspaceSession: {
        created: true;
        modified: false;
      };
    };
    parameters: openWorkspaceSession.ParamsDefinition;
    rid: 'ri.action.open-workspace-session';
    status: 'ACTIVE';
    type: 'action';
    unsanitizedApiName: 'open-workspace-session';

    signatures: openWorkspaceSession.Signatures;
  };
  apiName: 'openWorkspaceSession';
  type: 'action';
  unsanitizedApiName: 'open-workspace-session';
  osdkMetadata: typeof $osdkMetadata;
}

export const openWorkspaceSession: openWorkspaceSession = {
  apiName: 'openWorkspaceSession',
  type: 'action',
  unsanitizedApiName: 'open-workspace-session',
  osdkMetadata: $osdkMetadata,
};
