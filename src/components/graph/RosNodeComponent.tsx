import { Handle, Position, type Node, type NodeProps } from '@xyflow/react';
import ConfidenceDot from '../ConfidenceDot';
import type { GraphNodeData } from '../../types/graph';
import styles from './RosNodeComponent.module.css';

type RosNode = Node<GraphNodeData, 'rosNode'>;

export function RosNodeComponent({ data, selected }: NodeProps<RosNode>) {
  const d = data;

  const diffClass =
    d.diffStatus === 'added' ? styles.added :
    d.diffStatus === 'removed' ? styles.removed :
    d.diffStatus === 'changed' ? styles.changed :
    '';

  return (
    <div className={`${styles.node} ${diffClass} ${selected ? styles.selected : ''}`}>
      <Handle type="target" position={Position.Left} />

      <div className={styles.header}>
        <ConfidenceDot confidence={d.confidence} />
        <span className={styles.name}>{d.label}</span>
      </div>
      <div className={styles.impl}>
        {d.package}/{d.executable}
      </div>

      <Handle type="source" position={Position.Right} />
    </div>
  );
}
