import { useEffect, useState, useCallback } from 'react';
import {
  ReactFlow,
  Background,
  Controls,
  MiniMap,
  type Node,
  type Edge,
} from '@xyflow/react';

import { NamespaceGroup } from '../../components/graph/NamespaceGroup';
import { RosNodeComponent } from '../../components/graph/RosNodeComponent';
import { TopicNodeComponent } from '../../components/graph/TopicNodeComponent';
import { CommunicationEdge } from '../../components/graph/CommunicationEdge';
import { computeLayout } from '../../utils/elkLayout';
import type { GraphData, DiffMap } from '../../types/graph';
import styles from './ComputedGraph.module.css';

const NODE_TYPES = {
  namespaceGroup: NamespaceGroup,
  rosNode: RosNodeComponent,
  topicNode: TopicNodeComponent,
};

const EDGE_TYPES = {
  communicationEdge: CommunicationEdge,
};

interface Props {
  graphData: GraphData;
  diffMap: DiffMap;
}

export function ComputedGraph({ graphData, diffMap }: Props) {
  const [nodes, setNodes] = useState<Node[]>([]);
  const [edges, setEdges] = useState<Edge[]>([]);
  const [layoutRunning, setLayoutRunning] = useState(false);

  useEffect(() => {
    const isGraphEmpty = graphData.nodes.length === 0 && graphData.topics.length === 0;
    if (isGraphEmpty) {
      setNodes((current) => (current.length === 0 ? current : []));
      setEdges((current) => (current.length === 0 ? current : []));
      setLayoutRunning(false);
      return;
    }

    const patchedGraphData: GraphData = {
      ...graphData,
      nodes: graphData.nodes.map((n) => ({
        ...n,
        diffStatus:
          diffMap.size > 0 ? diffMap.get(n.id) ?? 'unchanged' : undefined,
      })),
      topics: graphData.topics.map((t) => ({
        ...t,
        diffStatus:
          diffMap.size > 0 ? diffMap.get(t.id) ?? 'unchanged' : undefined,
      })),
    };

    let cancelled = false;
    setLayoutRunning(true);

    computeLayout(patchedGraphData)
      .then(({ nodes: n, edges: e }) => {
        if (cancelled) return;
        setNodes(n);
        setEdges(e);
      })
      .catch((err) => {
        if (cancelled) return;
        console.error('ELK layout failed:', err);
        setNodes([]);
        setEdges([]);
      })
      .finally(() => {
        if (!cancelled) setLayoutRunning(false);
      });

    return () => {
      cancelled = true;
    };
  }, [graphData, diffMap]);

  const onNodesChange = useCallback(() => {}, []);
  const onEdgesChange = useCallback(() => {}, []);

  return (
    <div className={styles.canvas}>
      {layoutRunning && (
        <div className={styles.loadingOverlay}>
          <span className={styles.spinner} aria-label="Computing layout" />
        </div>
      )}

      <ReactFlow
        nodes={nodes}
        edges={edges}
        nodeTypes={NODE_TYPES}
        edgeTypes={EDGE_TYPES}
        onNodesChange={onNodesChange}
        onEdgesChange={onEdgesChange}
        fitView
        fitViewOptions={{ padding: 0.15 }}
        minZoom={0.2}
        maxZoom={3}
        proOptions={{ hideAttribution: false }}
        nodesDraggable={false}
        nodesConnectable={false}
        elementsSelectable={true}
      >
        <Background color="var(--border)" gap={20} size={1} />
        <Controls showInteractive={false} />
        <MiniMap
          nodeColor={(n) => {
            if (n.type === 'namespaceGroup') return 'var(--bg2)';
            if (n.type === 'topicNode') return 'var(--accent)';
            return 'var(--accent)';
          }}
          maskColor="rgba(14,17,23,0.7)"
          style={{ background: 'var(--bg1)', border: '1px solid var(--border)' }}
        />

        <defs>
          <marker
            id="arrowhead"
            markerWidth="8"
            markerHeight="8"
            refX="6"
            refY="3"
            orient="auto"
          >
            <path d="M0,0 L0,6 L8,3 z" fill="var(--border-hi)" />
          </marker>
        </defs>
      </ReactFlow>
    </div>
  );
}
