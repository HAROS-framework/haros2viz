import type {
  PublisherDeclaration,
  TimerDeclaration,
  ParameterDeclaration,
  NodeImplementation,
} from '../types/layer1';
import type {
  LaunchDescription,
  LaunchAction,
  LaunchSubstitution,
  Remapping,
  NodeAction,
  DeclareArgumentAction,
  IncludeAction,
  GroupAction,
  PushNamespaceAction,
  SetParameterAction,
} from '../types/layer2';
import type {
  ExecutionConfiguration,
  ExecutionCommand,
} from '../types/layer3';
import type { SourceRef, IRExpression } from '../types/common';

const defaultProvenance = {
  extraction_method: 'static_analysis' as const,
  confidence: 1,
};

export function buildPublisherDeclaration(
  overrides?: Partial<PublisherDeclaration>
): PublisherDeclaration {
  const base: PublisherDeclaration = {
    id: 'pub_1',
    topic_name: 'image_raw',
    message_type: 'sensor_msgs/msg/Image',
    qos_profile: {
      history: 'keep_last',
      reliability: 'reliable',
      durability: 'volatile',
    },
    creation_conditions: [],
    provenance: defaultProvenance,
  } as PublisherDeclaration;
  return { ...base, ...overrides } as PublisherDeclaration;
}

export function buildTimerDeclaration(
  overrides?: Partial<TimerDeclaration>
): TimerDeclaration {
  const base: TimerDeclaration = {
    id: 'timer_1',
    period: { nanoseconds: 33_000_000 },
    callback_info: { type: 'timer', function_name: 'on_timer' },
    creation_conditions: [],
    provenance: defaultProvenance,
  } as TimerDeclaration;
  return { ...base, ...overrides } as TimerDeclaration;
}

export function buildParameterDeclaration(
  overrides?: Partial<ParameterDeclaration>
): ParameterDeclaration {
  const base: ParameterDeclaration = {
    id: 'param_1',
    name: 'use_camera',
    type: 'bool',
    default_value: true,
    provenance: defaultProvenance,
  } as ParameterDeclaration;
  return { ...base, ...overrides } as ParameterDeclaration;
}

export function buildNodeImplementation(
  overrides?: Partial<NodeImplementation>
): NodeImplementation {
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
    provenance: defaultProvenance,
  } as NodeImplementation;
  return { ...base, ...overrides } as NodeImplementation;
}

export function buildLaunchSubstitution(
  overrides?: Partial<LaunchSubstitution>
): LaunchSubstitution {
  const base: LaunchSubstitution = {
    type: 'literal',
    value: '',
  } as LaunchSubstitution;
  return { ...base, ...overrides } as LaunchSubstitution;
}

export function buildRemapping(overrides?: Partial<Remapping>): Remapping {
  const base: Remapping = {
    from: 'input',
    to: buildLaunchSubstitution({ type: 'literal', value: 'output' }),
  };
  return { ...base, ...overrides } as Remapping;
}

export function buildNodeAction(overrides?: Partial<NodeAction>): NodeAction {
  const base: NodeAction = {
    id: 'node_1',
    action_type: 'node',
    conditions: [],
    provenance: defaultProvenance,
    package: buildLaunchSubstitution({ type: 'literal', value: 'test_pkg' }),
    executable: buildLaunchSubstitution({ type: 'literal', value: 'camera_node' }),
    name: buildLaunchSubstitution({ type: 'literal', value: 'camera_driver' }),
    namespace: buildLaunchSubstitution({ type: 'literal', value: 'sensors' }),
    parameters: {},
    remappings: [],
    ros_arguments: [],
  } as NodeAction;
  return { ...base, ...overrides } as NodeAction;
}

export function buildDeclareArgumentAction(
  overrides?: Partial<DeclareArgumentAction>
): DeclareArgumentAction {
  const base: DeclareArgumentAction = {
    id: 'arg_1',
    action_type: 'declare_argument',
    conditions: [],
    provenance: defaultProvenance,
    name: 'use_camera',
    default_value: buildLaunchSubstitution({ type: 'literal', value: 'true' }),
  } as DeclareArgumentAction;
  return { ...base, ...overrides } as DeclareArgumentAction;
}

export function buildIncludeAction(
  overrides?: Partial<IncludeAction>
): IncludeAction {
  const base: IncludeAction = {
    id: 'include_1',
    action_type: 'include',
    conditions: [],
    provenance: defaultProvenance,
    included_launch_id: 'included_launch',
    argument_mappings: {},
  } as IncludeAction;
  return { ...base, ...overrides } as IncludeAction;
}

export function buildGroupAction(overrides?: Partial<GroupAction>): GroupAction {
  const base: GroupAction = {
    id: 'group_1',
    action_type: 'group',
    conditions: [],
    provenance: defaultProvenance,
    children: [],
    namespace: buildLaunchSubstitution({ type: 'literal', value: 'group_ns' }),
    set_parameters: {},
  } as GroupAction;
  return { ...base, ...overrides } as GroupAction;
}

export function buildPushNamespaceAction(
  overrides?: Partial<PushNamespaceAction>
): PushNamespaceAction {
  const base: PushNamespaceAction = {
    id: 'push_namespace_1',
    action_type: 'push_namespace',
    conditions: [],
    provenance: defaultProvenance,
    namespace: buildLaunchSubstitution({ type: 'literal', value: 'nested' }),
    children: [],
  } as PushNamespaceAction;
  return { ...base, ...overrides } as PushNamespaceAction;
}

export function buildSetParameterAction(
  overrides?: Partial<SetParameterAction>
): SetParameterAction {
  const base: SetParameterAction = {
    id: 'set_param_1',
    action_type: 'set_parameter',
    conditions: [],
    provenance: defaultProvenance,
    name: 'frequency',
    value: buildLaunchSubstitution({ type: 'literal', value: 10 }),
    target_scope: 'local',
  } as SetParameterAction;
  return { ...base, ...overrides } as SetParameterAction;
}

export function buildLaunchDescription(
  overrides?: Partial<LaunchDescription>
): LaunchDescription {
  const base: LaunchDescription = {
    id: 'launch_1',
    launch_file_id: 'launch/launch_1.py',
    format: 'python',
    actions: {},
    launch_sequence: [],
    provenance: defaultProvenance,
  } as LaunchDescription;
  return { ...base, ...overrides } as LaunchDescription;
}

export function buildExecutionCommand(
  overrides?: Partial<ExecutionCommand>
): ExecutionCommand {
  const base: ExecutionCommand = {
    type: 'launch',
    launch_file: 'launch_1',
    arguments: {},
  } as ExecutionCommand;
  return { ...base, ...overrides } as ExecutionCommand;
}

export function buildExecutionConfiguration(
  overrides?: Partial<ExecutionConfiguration>
): ExecutionConfiguration {
  const base: ExecutionConfiguration = {
    id: 'config_1',
    name: 'default',
    description: 'Test configuration',
    global_parameter_values: {},
    execution_commands: [],
  } as ExecutionConfiguration;
  return { ...base, ...overrides } as ExecutionConfiguration;
}

export function makeSource(file: string, line?: number): SourceRef {
  return { file_path: file, line_start: line ?? 1 };
}

export function makeCondition(): IRExpression {
  return ['eq', ['launch_arg_get', 'use_camera'], 'true'];
}
