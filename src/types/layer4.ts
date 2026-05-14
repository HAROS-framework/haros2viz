/**
 * Layer 4: Runtime Entities (instantiated from Layer 1 NodeImplementations)
 */

import type { Duration, ElementProvenance, QoSProfile } from './common';

export interface Node {
  id: string;
  canonical_name: string; // fully qualified: /namespace/node_name
  package: string;
  executable: string;
  node_type: 'standard' | 'lifecycle' | 'component';
  language: 'cpp' | 'python';
  parameters: Parameter[];
  provenance: ElementProvenance;
}

export interface Publication {
  id: string;
  node_id: string; // references Node.id
  topic_name: string;
  message_type: string;
  qos_profile: QoSProfile;
  provenance: ElementProvenance;
}

export interface Subscription {
  id: string;
  node_id: string; // references Node.id
  topic_name: string;
  message_type: string;
  qos_profile: QoSProfile;
  provenance: ElementProvenance;
}

export interface Timer {
  id: string;
  node_id: string; // references Node.id
  period: Duration;
  autostart?: boolean;
  oneshot?: boolean;
  provenance: ElementProvenance;
}

export interface Parameter {
  id: string;
  node_id: string; // references Node.id
  name: string;
  type: 'int' | 'double' | 'string' | 'bool' | 'int_array' | 'double_array' | 'string_array' | 'bool_array';
  value?: unknown;
  provenance: ElementProvenance;
}
