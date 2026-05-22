import type { NodeImplementation } from '../types/layer1';
import type { Node, Publication, Subscription, Timer, Parameter } from '../types/layer4';
import type { InterpretedNodeAction, ResolutionIssue } from './types';
import { evaluateConditions } from './irEvaluator';

interface InstantiationResults {
  nodes: Node[];
  publications: Publication[];
  subscriptions: Subscription[];
  timers: Timer[];
  parameters: Parameter[];
  resolutionIssues: ResolutionIssue[];
}

export function instantiateNodes(
  interpretedNodes: InterpretedNodeAction[],
  allNodeImpls: Map<string, NodeImplementation>,
  configId: string
): {
  nodes: Node[];
  nodeImplMap: Map<string, NodeImplementation>;
  resolutionIssues: ResolutionIssue[];
} {
  const nodes: Node[] = [];
  const nodeImplMap = new Map<string, NodeImplementation>();
  const resolutionIssues: ResolutionIssue[] = [];
  const canonicalNameMap = new Map<string, string>();
  const usedIds = new Set<string>();

  for (const action of interpretedNodes) {
    const implKey = `${action.resolvedPackage}/${action.resolvedExecutable}`;
    const nodeImpl = allNodeImpls.get(implKey);
    if (!nodeImpl) {
      resolutionIssues.push({
        id: `issue:${configId}:${action.sourceActionId}:missing_impl`,
        type: 'missing_implementation',
        message: `No NodeImplementation found for ${implKey}`,
        severity: 'error',
        relatedActionId: action.sourceActionId,
        details: { package: action.resolvedPackage, executable: action.resolvedExecutable },
      });
      continue;
    }

    let nodeId = `node:${configId}:${action.sourceActionId}`;
    if (usedIds.has(nodeId)) {
      let suffix = 1;
      while (usedIds.has(`${nodeId}:${suffix}`)) {
        suffix += 1;
      }
      nodeId = `${nodeId}:${suffix}`;
    }
    usedIds.add(nodeId);

    const canonicalName = qualifyCanonicalName(action.resolvedNamespace, action.resolvedName ?? action.resolvedExecutable);
    if (canonicalNameMap.has(canonicalName)) {
      resolutionIssues.push({
        id: `issue:${configId}:${action.sourceActionId}:duplicate_node`,
        type: 'duplicate_node',
        message: `Duplicate canonical node name ${canonicalName}`,
        severity: 'warning',
        relatedActionId: action.sourceActionId,
        details: { canonicalName, previousNodeId: canonicalNameMap.get(canonicalName) },
      });
    } else {
      canonicalNameMap.set(canonicalName, nodeId);
    }

    const node: Node = {
      id: nodeId,
      canonical_name: canonicalName,
      package: nodeImpl.package,
      executable: nodeImpl.executable,
      node_type: nodeImpl.node_type,
      language: nodeImpl.language,
      parameters: [],
      provenance: nodeImpl.provenance,
    };

    nodes.push(node);
    nodeImplMap.set(nodeId, nodeImpl);
  }

  return { nodes, nodeImplMap, resolutionIssues };
}

export function instantiateCommunication(
  interpretedNodes: InterpretedNodeAction[],
  nodeImplMap: Map<string, NodeImplementation>,
  configId: string
): Omit<InstantiationResults, 'nodes'> {
  const publications: Publication[] = [];
  const subscriptions: Subscription[] = [];
  const timers: Timer[] = [];
  const parameters: Parameter[] = [];
  const resolutionIssues: ResolutionIssue[] = [];

  for (const action of interpretedNodes) {
    const nodeEntries = Array.from(nodeImplMap.entries()).filter(([nodeId]) =>
      nodeId.startsWith(`node:${configId}:${action.sourceActionId}`)
    );
    if (nodeEntries.length === 0) {
      continue;
    }
    const [nodeId, nodeImpl] = nodeEntries[0];

    const evaluationContext = {
      argumentValues: action.argumentValues,
      parameterValues: action.resolvedParameters,
      selectedFeatures: new Set<string>(),
      loopVariables: {},
    };

    const nodeTimers: Timer[] = nodeImpl.timers
      .filter((timer) => evaluateConditions(timer.creation_conditions, evaluationContext) !== false)
      .map((timer) => ({
        id: `timer:${nodeId}:${timer.id}`,
        node_id: nodeId,
        period: timer.period,
        autostart: timer.autostart,
        oneshot: timer.oneshot,
        provenance: timer.provenance,
      }));

    const nodeParameters: Parameter[] = nodeImpl.parameters
      .filter((param) => evaluateConditions(param.creation_conditions, evaluationContext) !== false)
      .map((param) => ({
        id: `param:${nodeId}:${param.id}`,
        node_id: nodeId,
        name: param.name,
        type: param.type,
        value: action.resolvedParameters[param.name] ?? param.default_value,
        provenance: param.provenance,
      }));

    const nodePublications: Publication[] = nodeImpl.publishers
      .filter((publisher) => evaluateConditions(publisher.creation_conditions, evaluationContext) !== false)
      .map((publisher) => ({
        id: `pub:${nodeId}:${publisher.id}`,
        node_id: nodeId,
        topic_name: publisher.topic_name,
        message_type: publisher.message_type,
        qos_profile: publisher.qos_profile,
        provenance: publisher.provenance,
      }));

    const nodeSubscriptions: Subscription[] = nodeImpl.subscriptions
      .filter((subscription) => evaluateConditions(subscription.creation_conditions, evaluationContext) !== false)
      .map((subscription) => ({
        id: `sub:${nodeId}:${subscription.id}`,
        node_id: nodeId,
        topic_name: subscription.topic_name,
        message_type: subscription.message_type,
        qos_profile: subscription.qos_profile,
        provenance: subscription.provenance,
      }));

    publications.push(...nodePublications);
    subscriptions.push(...nodeSubscriptions);
    timers.push(...nodeTimers);
    parameters.push(...nodeParameters);
  }

  return { publications, subscriptions, timers, parameters, resolutionIssues };
}

export function applyRemappings(
  publications: Publication[],
  subscriptions: Subscription[],
  interpretedNodes: InterpretedNodeAction[],
  configId: string
): void {
  const remapByNode = new Map<string, Array<{ from: string; to: string }>>();

  for (const action of interpretedNodes) {
    const matchingNodeIds = publications
      .concat(subscriptions)
      .map((entity) => entity.node_id)
      .filter((nodeId) => nodeId.startsWith(`node:${configId}:${action.sourceActionId}`));

    for (const nodeId of matchingNodeIds) {
      if (action.remappings.length > 0) {
        remapByNode.set(nodeId, action.remappings);
      }
    }
  }

  for (const pub of publications) {
    const remaps = remapByNode.get(pub.node_id);
    if (!remaps) continue;
    for (const remap of remaps) {
      if (pub.topic_name === remap.from) {
        pub.topic_name = remap.to;
      }
    }
  }

  for (const sub of subscriptions) {
    const remaps = remapByNode.get(sub.node_id);
    if (!remaps) continue;
    for (const remap of remaps) {
      if (sub.topic_name === remap.from) {
        sub.topic_name = remap.to;
      }
    }
  }
}

function qualifyCanonicalName(namespace: string, name: string): string {
  const ns = namespace.trim();
  const nodeName = name.trim();
  if (!ns || ns === '/') {
    return `/${nodeName}`;
  }
  if (nodeName.startsWith('/')) {
    return nodeName;
  }
  return ns.endsWith('/') ? `${ns}${nodeName}` : `${ns}/${nodeName}`;
}
