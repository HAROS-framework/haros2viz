/**
 * Layer 1: Node Implementations and Declarations
 */

import type { Duration, ElementProvenance, IRExpression, SourceRef, QoSProfile } from './common';

export type NodeType = 'standard' | 'lifecycle' | 'component';
export type Language = 'cpp' | 'python';

export interface CallbackInfo {
  type:
    | 'timer'
    | 'subscription'
    | 'service'
    | 'action_execute'
    | 'lifecycle_transition'
    | 'parameter_event'
    | 'custom';
  function_name?: string;
  source_location?: SourceRef;
}

export interface PublisherDeclaration {
  id: string;
  topic_name: string;
  message_type: string;
  qos_profile: QoSProfile;
  creation_conditions: IRExpression[];
  callback_info?: CallbackInfo;
  provenance: ElementProvenance;
}

export interface SubscriptionDeclaration {
  id: string;
  topic_name: string;
  message_type: string;
  qos_profile: QoSProfile;
  creation_conditions: IRExpression[];
  callback_info?: CallbackInfo;
  provenance: ElementProvenance;
}

export interface ServiceServerDeclaration {
  id: string;
  service_name: string;
  service_type: string;
  creation_conditions: IRExpression[];
  callback_info?: CallbackInfo;
  provenance: ElementProvenance;
}

export interface ServiceClientDeclaration {
  id: string;
  service_name: string;
  service_type: string;
  creation_conditions: IRExpression[];
  callback_info?: CallbackInfo;
  provenance: ElementProvenance;
}

export interface ActionServerDeclaration {
  id: string;
  action_name: string;
  action_type: string;
  creation_conditions: IRExpression[];
  callback_info?: CallbackInfo;
  provenance: ElementProvenance;
}

export interface ActionClientDeclaration {
  id: string;
  action_name: string;
  action_type: string;
  creation_conditions: IRExpression[];
  callback_info?: CallbackInfo;
  provenance: ElementProvenance;
}

export interface TimerDeclaration {
  id: string;
  period: Duration;
  callback_info: CallbackInfo;
  creation_conditions: IRExpression[];
  autostart?: boolean;
  oneshot?: boolean;
  provenance: ElementProvenance;
}

export interface ParameterDeclaration {
  id: string;
  name: string;
  type:
    | 'int'
    | 'double'
    | 'string'
    | 'bool'
    | 'int_array'
    | 'double_array'
    | 'string_array'
    | 'bool_array';
  default_value?: unknown;
  description?: string;
  read_only?: boolean;
  provenance: ElementProvenance;
}

export interface NodeImplementation {
  id: string;
  package: string;
  executable: string;
  node_name?: string;
  node_namespace?: string;
  node_type: NodeType;
  language: Language;
  publishers: PublisherDeclaration[];
  subscriptions: SubscriptionDeclaration[];
  service_servers: ServiceServerDeclaration[];
  service_clients: ServiceClientDeclaration[];
  action_servers: ActionServerDeclaration[];
  action_clients: ActionClientDeclaration[];
  timers: TimerDeclaration[];
  parameters: ParameterDeclaration[];
  provenance: ElementProvenance;
}
