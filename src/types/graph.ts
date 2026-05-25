import type { QoSProfile } from './common';

/** One running ROS node in the graph. */
export interface GraphNodeData extends Record<string, unknown> {
  /** Fully qualified canonical name, e.g. /sensors/camera_driver */
  id: string;
  /** Display label — last path segment, e.g. camera_driver */
  label: string;
  /** Fully qualified namespace, e.g. /sensors  (always starts with /) */
  namespace: string;
  package: string;
  executable: string;
  /** ID of the NodeImplementation in the model, if known */
  nodeImplId?: string;
  confidence: number;
  parameters: Record<string, unknown>;
  configurationId: string;
  /** Set during diff: undefined means not in diff mode */
  diffStatus?: 'added' | 'removed' | 'changed' | 'unchanged';
}

/** One active ROS topic in the graph. */
export interface GraphTopicData extends Record<string, unknown> {
  /** Fully qualified topic name, e.g. /sensors/camera/image_raw */
  id: string;
  /** Display label — last path segment */
  label: string;
  messageType: string;
  /** Dominant QoS reliability across all publishers */
  reliability: 'reliable' | 'best_effort';
  configurationId: string;
  diffStatus?: 'added' | 'removed' | 'changed' | 'unchanged';
}

/** One directed publication or subscription edge. */
export interface GraphEdgeData {
  id: string;
  /** Canonical name of the node that publishes or subscribes */
  nodeId: string;
  /** Fully qualified topic name */
  topicId: string;
  direction: 'publish' | 'subscribe';
  qosProfile: QoSProfile;
  configurationId: string;
}

/** Everything the graph component needs to render. */
export interface GraphData {
  nodes: GraphNodeData[];
  topics: GraphTopicData[];
  edges: GraphEdgeData[];
}

/** Result of diffing two GraphData objects. */
export type DiffMap = Map<string, 'added' | 'removed' | 'changed' | 'unchanged'>;
