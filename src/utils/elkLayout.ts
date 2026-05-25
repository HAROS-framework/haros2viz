import ELK, { type ElkExtendedEdge, type ElkNode } from 'elkjs/lib/elk.bundled.js';
import type { Node, Edge } from '@xyflow/react';
import type { GraphData } from '../types/graph';

const elk = new ELK();

const ROS_NODE_W = 200;
const ROS_NODE_H = 64;
const TOPIC_NODE_W = 160;
const TOPIC_NODE_H = 36;

const ROOT_LAYOUT_OPTIONS: Record<string, string> = {
  'elk.algorithm': 'layered',
  'elk.direction': 'RIGHT',
  'elk.layered.spacing.nodeNodeBetweenLayers': '80',
  'elk.spacing.nodeNode': '40',
  'elk.hierarchyHandling': 'INCLUDE_CHILDREN',
  'elk.padding': '[top=20,left=20,bottom=20,right=20]',
};

const GROUP_LAYOUT_OPTIONS: Record<string, string> = {
  'elk.algorithm': 'layered',
  'elk.direction': 'DOWN',
  'elk.spacing.nodeNode': '20',
  'elk.padding': '[top=36,left=12,bottom=12,right=12]',
};

export async function computeLayout(
  graphData: GraphData
): Promise<{ nodes: Node[]; edges: Edge[] }> {
  if (graphData.nodes.length === 0) {
    return { nodes: [], edges: [] };
  }

  const namespaces = [...new Set(graphData.nodes.map((n) => n.namespace))].sort();

  const elkChildren: ElkNode[] = [
    ...namespaces.map((ns) => ({
      id: `ns__${ns}`,
      layoutOptions: GROUP_LAYOUT_OPTIONS,
      children: graphData.nodes
        .filter((n) => n.namespace === ns)
        .map((n) => ({ id: n.id, width: ROS_NODE_W, height: ROS_NODE_H })),
    })),
    ...graphData.topics.map((t) => ({
      id: `topic__${t.id}`,
      width: TOPIC_NODE_W,
      height: TOPIC_NODE_H,
    })),
  ];

  const elkEdges: ElkExtendedEdge[] = graphData.edges.map((e) => ({
    id: e.id,
    sources: [e.direction === 'publish' ? e.nodeId : `topic__${e.topicId}`],
    targets: [e.direction === 'publish' ? `topic__${e.topicId}` : e.nodeId],
  }));

  const elkGraph: ElkNode = {
    id: 'root',
    layoutOptions: ROOT_LAYOUT_OPTIONS,
    children: elkChildren,
    edges: elkEdges,
  };

  const layouted = await elk.layout(elkGraph);

  const rfNodes: Node[] = [];
  const rfEdges: Edge[] = [];

  for (const child of layouted.children ?? []) {
    if (child.id.startsWith('ns__')) {
      const ns = child.id.slice('ns__'.length);
      rfNodes.push({
        id: child.id,
        type: 'namespaceGroup',
        position: { x: child.x ?? 0, y: child.y ?? 0 },
        style: { width: child.width, height: child.height },
        data: { namespace: ns },
        selectable: false,
        draggable: false,
      });

      for (const rosElkNode of child.children ?? []) {
        const nodeData = graphData.nodes.find((n) => n.id === rosElkNode.id);
        if (!nodeData) continue;
        rfNodes.push({
          id: rosElkNode.id,
          type: 'rosNode',
          parentId: child.id,
          extent: 'parent',
          position: { x: rosElkNode.x ?? 0, y: rosElkNode.y ?? 0 },
          data: nodeData as unknown as Record<string, unknown>,
          draggable: false,
        });
      }
    } else if (child.id.startsWith('topic__')) {
      const topicId = child.id.slice('topic__'.length);
      const topicData = graphData.topics.find((t) => t.id === topicId);
      if (!topicData) continue;
      rfNodes.push({
        id: child.id,
        type: 'topicNode',
        position: { x: child.x ?? 0, y: child.y ?? 0 },
        data: topicData as unknown as Record<string, unknown>,
        draggable: false,
      });
    }
  }

  for (const edge of graphData.edges) {
    const sourceId = edge.direction === 'publish' ? edge.nodeId : `topic__${edge.topicId}`;
    const targetId = edge.direction === 'publish' ? `topic__${edge.topicId}` : edge.nodeId;
    rfEdges.push({
      id: edge.id,
      source: sourceId,
      target: targetId,
      type: 'communicationEdge',
      data: {
        qosProfile: edge.qosProfile,
        direction: edge.direction,
      },
    });
  }

  return { nodes: rfNodes, edges: rfEdges };
}
