import type { ExecutionConfiguration } from '../types/layer3';
import type { Model } from '../types/model';
import { interpretLaunchDescription } from './launchInterpreter';
import { instantiateNodes, instantiateCommunication, applyRemappings } from './nodeInstantiator';
import { deriveTopics } from './topicDeriver';
import { detectDuplicateCanonicalNodeNames, detectTopicCollisions } from './conflictDetector';
import type { ResolutionOutput, ResolutionIssue, InterpretedNodeAction } from './types';

function findLaunchDescription(
  allDescriptions: Map<string, { id: string; launch_file_id: string }>,
  launchFile: string
): string | null {
  if (allDescriptions.has(launchFile)) {
    return launchFile;
  }

  for (const desc of allDescriptions.values()) {
    if (desc.launch_file_id === launchFile) {
      return desc.id;
    }
  }

  return null;
}

export function resolveConfiguration(
  config: ExecutionConfiguration,
  model: Model
): ResolutionOutput {
  const allDescriptions = new Map(model.launch_descriptions.map((ld) => [ld.id, ld]));
  const allNodeImpls = new Map(model.node_implementations.map((ni) => [`${ni.package}/${ni.executable}`, ni]));

  const interpretedNodes: InterpretedNodeAction[] = [];
  const resolutionIssues: ResolutionIssue[] = [];

  for (const command of config.execution_commands) {
    if (command.type === 'launch') {
      const launchDescId = findLaunchDescription(allDescriptions, command.launch_file);
      if (!launchDescId) {
        resolutionIssues.push({
          id: `issue:${config.id}:missing_launch:${command.launch_file}`,
          type: 'missing_implementation',
          message: `Launch description not found for ${command.launch_file}`,
          severity: 'error',
          details: { launch_file: command.launch_file },
        });
        continue;
      }

      const initialScope = {
        namespaceStack: [],
        parameters: { ...(config.global_parameter_values ?? {}) },
        argumentValues: { ...(command.arguments ?? {}) },
      };

      interpretedNodes.push(
        ...interpretLaunchDescription(launchDescId, allDescriptions, initialScope)
      );
    } else {
      const nodeAction: InterpretedNodeAction = {
        sourceActionId: `run:${command.package}/${command.executable}`,
        launchDescriptionId: '',
        resolvedPackage: command.package,
        resolvedExecutable: command.executable,
        resolvedName: null,
        resolvedNamespace: '/',
        argumentValues: { ...(command.arguments ?? {}) },
        resolvedParameters: { ...(command.parameters ?? {}) },
        remappings: [],
        rosArguments: [],
        confidence: 1.0,
        provenance: { extraction_method: 'runtime_discovery', confidence: 1 },
      };
      interpretedNodes.push(nodeAction);
    }
  }

  const { nodes, nodeImplMap, resolutionIssues: nodeIssues } = instantiateNodes(
    interpretedNodes,
    allNodeImpls,
    config.id
  );

  const commResult = instantiateCommunication(interpretedNodes, nodeImplMap, config.id);
  applyRemappings(commResult.publications, commResult.subscriptions, interpretedNodes, config.id);

  const topics = deriveTopics(commResult.publications, commResult.subscriptions, config.id);

  const duplicateNodeIssues = detectDuplicateCanonicalNodeNames(nodes, config.id);
  const topicCollisionIssues = detectTopicCollisions(topics, config.id);

  const allIssues = [
    ...resolutionIssues,
    ...nodeIssues,
    ...commResult.resolutionIssues,
    ...duplicateNodeIssues,
    ...topicCollisionIssues,
  ];

  return {
    configurationId: config.id,
    nodes,
    publications: commResult.publications,
    subscriptions: commResult.subscriptions,
    topics,
    timers: commResult.timers,
    parameters: commResult.parameters,
    resolutionIssues: allIssues,
  };
}
