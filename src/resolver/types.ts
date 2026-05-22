import type { ExecutionConfiguration } from '../types/layer3';
import type { Model } from '../types/model';
import type {
  Node,
  Publication,
  Subscription,
  Timer,
  Parameter,
} from '../types/layer4';
import type { Topic } from '../types/layer5';
import type {
  LaunchDescription,
  LaunchAction,
  LaunchSubstitution,
} from '../types/layer2';
import type { ElementProvenance, IRExpression } from '../types/common';

export interface EvaluationContext {
  argumentValues: Record<string, string>;
  parameterValues: Record<string, unknown>;
  selectedFeatures: Set<string>;
  loopVariables: Record<string, unknown>;
}

export interface ScopeContext {
  namespaceStack: string[];
  parameters: Record<string, unknown>;
  argumentValues: Record<string, string>;
}

export interface InterpretedNodeAction {
  sourceActionId: string;
  launchDescriptionId: string;
  resolvedPackage: string;
  resolvedExecutable: string;
  resolvedName: string | null;
  resolvedNamespace: string;
  argumentValues: Record<string, string>;
  resolvedParameters: Record<string, unknown>;
  remappings: Array<{ from: string; to: string }>;
  rosArguments: string[];
  confidence: number;
  provenance: ElementProvenance;
}

export interface ResolutionIssue {
  id: string;
  type:
    | 'duplicate_node'
    | 'missing_implementation'
    | 'unresolved_substitution'
    | 'remapping_conflict'
    | 'unknown_launch_action'
    | 'other';
  message: string;
  severity: 'critical' | 'error' | 'warning' | 'info';
  relatedNodeId?: string;
  relatedActionId?: string;
  details?: Record<string, unknown>;
}

export interface ResolutionOutput {
  configurationId: string;
  nodes: Node[];
  publications: Publication[];
  subscriptions: Subscription[];
  topics: Topic[];
  timers: Timer[];
  parameters: Parameter[];
  resolutionIssues: ResolutionIssue[];
}

export type DiffStatus =
  | { status: 'added' }
  | { status: 'removed' }
  | { status: 'changed'; changedFields: string[] }
  | { status: 'unchanged' };

export type CanonicalEntityKey = string;

export interface ResolverContext {
  model: Model;
  config: ExecutionConfiguration;
}

export type ResolverOutput = ResolutionOutput;

export type ResolvedLaunchDescription = LaunchDescription;
export type ResolvedLaunchAction = LaunchAction;
export type ResolvedLaunchSubstitution = LaunchSubstitution;
export type ResolvedIRExpression = IRExpression;
