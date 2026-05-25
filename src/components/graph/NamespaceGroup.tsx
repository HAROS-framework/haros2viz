import type { Node, NodeProps } from '@xyflow/react';
import styles from './NamespaceGroup.module.css';

interface NamespaceGroupData extends Record<string, unknown> {
  namespace: string;
}

type NamespaceGroupNode = Node<NamespaceGroupData, 'namespaceGroup'>;

export function NamespaceGroup({ data }: NodeProps<NamespaceGroupNode>) {
  return (
    <div className={styles.group}>
      <div className={styles.label}>{data.namespace}</div>
    </div>
  );
}
