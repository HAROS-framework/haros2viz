/**
 * Top-level Model type combining all layers
 */

import type { Workspace } from './layer0';
import type { NodeImplementation } from './layer1';
import type { LaunchDescription } from './layer2';
import type { ExecutionConfiguration } from './layer3';
import type { Node, Publication, Subscription, Timer, Parameter } from './layer4';
import type { Topic } from './layer5';
import type { Issue, Metric, VerificationResult } from './layer6';

export interface Model {
  metamodel_version: string;
  project_name: string;
  extraction_timestamp: string;
  workspaces: Workspace[];
  node_implementations: NodeImplementation[];
  launch_descriptions: LaunchDescription[];
  execution_configurations: ExecutionConfiguration[];
  runtime: {
    nodes: Node[];
    publications: Publication[];
    subscriptions: Subscription[];
    timers: Timer[];
    parameters: Parameter[];
    topics: Topic[];
  };
  issues: Issue[];
  metrics: Metric[];
  verification_results: VerificationResult[];
}
