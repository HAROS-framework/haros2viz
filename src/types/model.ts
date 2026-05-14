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
  layers: {
    layer0: { workspaces: Workspace[] };
    layer1: { node_implementations: NodeImplementation[] };
    layer2: { launch_descriptions: LaunchDescription[] };
    layer3: {
      execution_configurations: ExecutionConfiguration[];
    };
    layer4: {
      nodes: Node[];
      publications: Publication[];
      subscriptions: Subscription[];
      timers: Timer[];
      parameters: Parameter[];
    };
    layer5: { topics: Topic[] };
    layer6: {
      issues: Issue[];
      metrics: Metric[];
      verification_results: VerificationResult[];
    };
  };
}
