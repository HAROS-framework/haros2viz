import type {
  PublisherDeclaration,
  TimerDeclaration,
  ParameterDeclaration,
  NodeImplementation,
} from '../types/layer1';
import type { SourceRef, IRExpression } from '../types/common';

export function buildPublisherDeclaration(overrides?: Partial<PublisherDeclaration>): PublisherDeclaration {
  const base: PublisherDeclaration = {
    id: 'pub_1',
    topic_name: 'image_raw',
    message_type: 'sensor_msgs/msg/Image',
    qos_profile: { history: 'keep_last', reliability: 'reliable', durability: 'volatile' },
    creation_conditions: [],
    provenance: { extraction_method: 'static_analysis', confidence: 1 },
  } as PublisherDeclaration;
  return { ...base, ...overrides } as PublisherDeclaration;
}

export function buildTimerDeclaration(overrides?: Partial<TimerDeclaration>): TimerDeclaration {
  const base: TimerDeclaration = {
    id: 'timer_1',
    period: { nanoseconds: 33_000_000 }, // 33ms a common timer period for 30Hz updates
    callback_info: { type: 'timer', function_name: 'on_timer' },
    creation_conditions: [],
    provenance: { extraction_method: 'static_analysis', confidence: 1 },
  } as TimerDeclaration;
  return { ...base, ...overrides } as TimerDeclaration;
}

export function buildParameterDeclaration(overrides?: Partial<ParameterDeclaration>): ParameterDeclaration {
  const base: ParameterDeclaration = {
    id: 'param_1',
    name: 'use_camera',
    type: 'bool',
    default_value: true,
    provenance: { extraction_method: 'static_analysis', confidence: 1 },
  } as ParameterDeclaration;
  return { ...base, ...overrides } as ParameterDeclaration;
}

export function buildNodeImplementation(overrides?: Partial<NodeImplementation>): NodeImplementation {
  const base: NodeImplementation = {
    id: 'ni_1',
    package: 'test_pkg',
    executable: 'camera_node',
    node_type: 'standard',
    language: 'cpp',
    publishers: [],
    subscriptions: [],
    service_servers: [],
    service_clients: [],
    action_servers: [],
    action_clients: [],
    timers: [],
    parameters: [],
    provenance: { extraction_method: 'static_analysis', confidence: 1 },
  } as NodeImplementation;
  return { ...base, ...overrides } as NodeImplementation;
}

export function makeSource(file: string, line?: number): SourceRef {
  return { file_path: file, line_start: line ?? 1 };
}

export function makeCondition(): IRExpression {
  return ['eq', ['launch_arg_get', 'use_camera'], 'true'];
}
