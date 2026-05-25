import {
  BaseEdge,
  EdgeLabelRenderer,
  getBezierPath,
  type EdgeProps,
} from '@xyflow/react';
import type { QoSProfile } from '../../types/common';
import styles from './CommunicationEdge.module.css';
import { useState } from 'react';

interface CommunicationEdgeData {
  qosProfile: QoSProfile;
  direction: 'publish' | 'subscribe';
}

export function CommunicationEdge({
  id,
  sourceX,
  sourceY,
  targetX,
  targetY,
  sourcePosition,
  targetPosition,
  data,
}: EdgeProps) {
  const [hovered, setHovered] = useState(false);
  const d = data as CommunicationEdgeData | undefined;

  const [edgePath, labelX, labelY] = getBezierPath({
    sourceX,
    sourceY,
    sourcePosition,
    targetX,
    targetY,
    targetPosition,
  });

  const qos = d?.qosProfile;

  return (
    <>
      <BaseEdge
        id={id}
        path={edgePath}
        style={{ stroke: 'var(--border-hi)', strokeWidth: 1.5 }}
        markerEnd="url(#arrowhead)"
        interactionWidth={12}
      />

      <path
        d={edgePath}
        fill="none"
        stroke="transparent"
        strokeWidth={12}
        onMouseEnter={() => setHovered(true)}
        onMouseLeave={() => setHovered(false)}
        style={{ cursor: 'default' }}
      />

      {hovered && qos && (
        <EdgeLabelRenderer>
          <div
            className={styles.tooltip}
            style={{
              transform: `translate(-50%, -100%) translate(${labelX}px,${labelY - 8}px)`,
            }}
          >
            <div className={styles.row}>
              <span className={styles.key}>reliability</span>
              <span className={styles.val}>{qos.reliability}</span>
            </div>
            <div className={styles.row}>
              <span className={styles.key}>durability</span>
              <span className={styles.val}>{qos.durability}</span>
            </div>
            <div className={styles.row}>
              <span className={styles.key}>history</span>
              <span className={styles.val}>{qos.history}</span>
            </div>
          </div>
        </EdgeLabelRenderer>
      )}
    </>
  );
}
