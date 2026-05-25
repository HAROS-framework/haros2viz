import { Handle, Position, type Node, type NodeProps } from '@xyflow/react';
import type { GraphTopicData } from '../../types/graph';
import styles from './TopicNodeComponent.module.css';

type TopicNode = Node<GraphTopicData, 'topicNode'>;

export function TopicNodeComponent({ data }: NodeProps<TopicNode>) {
  const d = data;

  const reliabilityClass =
    d.reliability === 'best_effort' ? styles.bestEffort : styles.reliable;

  const diffClass =
    d.diffStatus === 'added' ? styles.added :
    d.diffStatus === 'removed' ? styles.removed :
    '';

  return (
    <div className={`${styles.pill} ${reliabilityClass} ${diffClass}`}>
      <Handle type="target" position={Position.Left} />

      <span className={styles.name}>{d.label}</span>
      <span className={styles.type}>{d.messageType}</span>

      <Handle type="source" position={Position.Right} />
    </div>
  );
}
