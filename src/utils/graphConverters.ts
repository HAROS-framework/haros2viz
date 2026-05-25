import type { GraphData, GraphEdgeData, GraphNodeData, GraphTopicData } from '../types/graph';
import type { Model } from '../types/model';
import type { ResolutionOutput } from '../resolver/types';
import type { QoSProfile } from '../types/common';
import type { Parameter } from '../types/layer4';

interface RuntimeNode {
  id: string;
  canonical_name: string;
  package: string;
  executable: string;
  node_implementation_id?: string | null;
  provenance: { confidence: number };
  parameters?: Parameter[];
  namespace?: string | null;
  execution_configuration_id?: string | null;
}

interface RuntimePublication {
  id: string;
  node_id: string;
  topic_name: string;
  qos_profile: QoSProfile;
  execution_configuration_id?: string | null;
}

interface RuntimeSubscription {
  id: string;
  node_id: string;
  topic_name: string;
  qos_profile: QoSProfile;
  execution_configuration_id?: string | null;
}

interface RuntimeTopic {
  id: string;
  name: string;
  message_type: string;
  qos_profile?: QoSProfile;
  execution_configuration_id?: string | null;
}

// ─── Path A: from pre-resolved model runtime ────────────────────────────────

export function graphDataFromRuntime(model: Model, configId: string): GraphData {
  const runtimeNodes = model.runtime.nodes as RuntimeNode[];
  const runtimeTopics = model.runtime.topics as RuntimeTopic[];
  const runtimePublications = model.runtime.publications as RuntimePublication[];
  const runtimeSubscriptions = model.runtime.subscriptions as RuntimeSubscription[];

  const nodes: GraphNodeData[] = runtimeNodes
    .filter((n) => n.execution_configuration_id === configId)
    .map((n) => ({
      id: n.canonical_name,
      label: lastSegment(n.canonical_name),
      namespace: normaliseNamespace(n.namespace ?? namespaceFromCanonicalName(n.canonical_name)),
      package: n.package,
      executable: n.executable,
      nodeImplId: n.node_implementation_id ?? undefined,
      confidence: n.provenance.confidence,
      parameters: parametersArrayToRecord(n.parameters),
      configurationId: configId,
    }));

  const topics: GraphTopicData[] = runtimeTopics
    .filter((t) => t.execution_configuration_id === configId)
    .map((t) => ({
      id: t.id,
      label: lastSegment(t.name),
      messageType: t.message_type,
      reliability: t.qos_profile?.reliability ?? 'reliable',
      configurationId: configId,
    }));

  const nodeIdToCanonical = new Map(
    runtimeNodes
      .filter((n) => n.execution_configuration_id === configId)
      .map((n) => [n.id, n.canonical_name])
  );

  const pubEdges: GraphEdgeData[] = runtimePublications
    .filter((p) => p.execution_configuration_id === configId)
    .map((p) => ({
      id: `pub:${p.id}`,
      nodeId: nodeIdToCanonical.get(p.node_id) ?? p.node_id,
      topicId: p.topic_name,
      direction: 'publish',
      qosProfile: p.qos_profile,
      configurationId: configId,
    }));

  const subEdges: GraphEdgeData[] = runtimeSubscriptions
    .filter((s) => s.execution_configuration_id === configId)
    .map((s) => ({
      id: `sub:${s.id}`,
      nodeId: nodeIdToCanonical.get(s.node_id) ?? s.node_id,
      topicId: s.topic_name,
      direction: 'subscribe',
      qosProfile: s.qos_profile,
      configurationId: configId,
    }));

  return { nodes, topics, edges: [...pubEdges, ...subEdges] };
}

// ─── Path B: from resolver output ───────────────────────────────────────────

export function graphDataFromResolution(output: ResolutionOutput): GraphData {
  const nodeIdToCanonical = new Map(output.nodes.map((n) => [n.id, n.canonical_name]));

  const nodes: GraphNodeData[] = output.nodes.map((n) => ({
    id: n.canonical_name,
    label: lastSegment(n.canonical_name),
    namespace: normaliseNamespace(
      (n as any).namespace ?? namespaceFromCanonicalName(n.canonical_name)
    ),
    package: n.package,
    executable: n.executable,
    nodeImplId: (n as any).nodeImplementationId ?? undefined,
    confidence: (n as any).confidence ?? 0,
    parameters: (n as any).parameters ?? {},
    configurationId: output.configurationId,
  }));

  const topics: GraphTopicData[] = output.topics.map((t) => ({
    id: t.name,
    label: lastSegment(t.name),
    messageType: t.message_type,
    reliability: t.qos_profile?.reliability ?? 'reliable',
    configurationId: output.configurationId,
  }));

  const pubEdges: GraphEdgeData[] = output.publications.map((p) => ({
    id: `pub:${p.id}`,
    nodeId: nodeIdToCanonical.get(p.node_id) ?? p.node_id,
    topicId: p.topic_name,
    direction: 'publish',
    qosProfile: p.qos_profile,
    configurationId: output.configurationId,
  }));

  const subEdges: GraphEdgeData[] = output.subscriptions.map((s) => ({
    id: `sub:${s.id}`,
    nodeId: nodeIdToCanonical.get(s.node_id) ?? s.node_id,
    topicId: s.topic_name,
    direction: 'subscribe',
    qosProfile: s.qos_profile,
    configurationId: output.configurationId,
  }));

  return { nodes, topics, edges: [...pubEdges, ...subEdges] };
}

function lastSegment(path: string): string {
  const parts = path.split('/').filter(Boolean);
  return parts[parts.length - 1] ?? path;
}

function normaliseNamespace(ns: string | null | undefined): string {
  if (!ns || ns === '/') return '/';
  const clean = ns.startsWith('/') ? ns : `/${ns}`;
  return clean.endsWith('/') ? clean.slice(0, -1) : clean;
}

function namespaceFromCanonicalName(canonicalName: string): string {
  const parts = canonicalName.split('/').filter(Boolean);
  if (parts.length <= 1) return '/';
  return `/${parts.slice(0, -1).join('/')}`;
}

function parametersArrayToRecord(parameters?: Parameter[]): Record<string, unknown> {
  const result: Record<string, unknown> = {};
  for (const parameter of parameters ?? []) {
    result[parameter.name] = parameter.value;
  }
  return result;
}

export function hasPreResolvedData(model: Model, configId: string): boolean {
  return (model.runtime.nodes as RuntimeNode[]).some(
    (n) => n.execution_configuration_id === configId
  );
}
