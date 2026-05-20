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

export interface DeclarationBase {
  id: string;
  creation_conditions: IRExpression[];
  provenance: ElementProvenance;
}

export interface PublisherDeclaration extends DeclarationBase {
  topic_name: string;
  message_type: string;
  qos_profile: QoSProfile;
  callback_info?: CallbackInfo;
}

export interface SubscriptionDeclaration extends DeclarationBase {
  topic_name: string;
  message_type: string;
  qos_profile: QoSProfile;
  callback_info?: CallbackInfo;
}

export interface ServiceServerDeclaration extends DeclarationBase {
  service_name: string;
  service_type: string;
  callback_info?: CallbackInfo;
}

export interface ServiceClientDeclaration extends DeclarationBase {
  service_name: string;
  service_type: string;
  callback_info?: CallbackInfo;
}

export interface ActionServerDeclaration extends DeclarationBase {
  action_name: string;
  action_type: string;
  callback_info?: CallbackInfo;
}

export interface ActionClientDeclaration extends DeclarationBase {
  action_name: string;
  action_type: string;
  callback_info?: CallbackInfo;
}

export interface TimerDeclaration extends DeclarationBase {
  period: Duration;
  callback_info: CallbackInfo
  autostart?: boolean;
  oneshot?: boolean;
}

export interface ParameterDeclaration extends DeclarationBase {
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
