import { describe, expect, it } from 'vitest';
import { instantiateNodes, instantiateCommunication, applyRemappings } from '../nodeInstantiator';
import type { InterpretedNodeAction } from '../types';
import type { NodeImplementation } from '../../types/layer1';

describe('nodeInstantiator', () => {
  it('instantiates nodes and reports missing implementations', () => {
    const interpreted: InterpretedNodeAction[] = [
      {
        sourceActionId: 'node1',
        launchDescriptionId: 'top',
        resolvedPackage: 'sensor_pkg',
        resolvedExecutable: 'camera_node',
        resolvedName: 'camera_driver',
        resolvedNamespace: '/sensors',
        argumentValues: {},
        resolvedParameters: {},
        remappings: [],
        rosArguments: [],
        confidence: 1,
        provenance: { extraction_method: 'static_analysis', confidence: 1 },
      },
      {
        sourceActionId: 'node2',
        launchDescriptionId: 'top',
        resolvedPackage: 'unknown_pkg',
        resolvedExecutable: 'missing_node',
        resolvedName: null,
        resolvedNamespace: '/',
        argumentValues: {},
        resolvedParameters: {},
        remappings: [],
        rosArguments: [],
        confidence: 1,
        provenance: { extraction_method: 'static_analysis', confidence: 1 },
      },
    ];

    const nodeImpl: NodeImplementation = {
      id: 'ni_1',
      package: 'sensor_pkg',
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
    };

    const allImpls = new Map<string, NodeImplementation>([['sensor_pkg/camera_node', nodeImpl]]);
    const result = instantiateNodes(interpreted, allImpls, 'configA');

    expect(result.nodes).toHaveLength(1);
    expect(result.nodes[0].canonical_name).toBe('/sensors/camera_driver');
    expect(result.resolutionIssues).toHaveLength(1);
    expect(result.resolutionIssues[0].type).toBe('missing_implementation');
  });

  it('instantiates publications and subscriptions and applies remappings', () => {
    const interpreted: InterpretedNodeAction[] = [
      {
        sourceActionId: 'node1',
        launchDescriptionId: 'top',
        resolvedPackage: 'sensor_pkg',
        resolvedExecutable: 'camera_node',
        resolvedName: 'camera_driver',
        resolvedNamespace: '/sensors',
        argumentValues: {},
        resolvedParameters: {},
        remappings: [{ from: '/image_raw', to: '/camera/image_raw' }],
        rosArguments: [],
        confidence: 1,
        provenance: { extraction_method: 'static_analysis', confidence: 1 },
      },
    ];

    const nodeImpl: NodeImplementation = {
      id: 'ni_1',
      package: 'sensor_pkg',
      executable: 'camera_node',
      node_type: 'standard',
      language: 'cpp',
      publishers: [
        {
          id: 'pub1',
          topic_name: '/image_raw',
          message_type: 'sensor_msgs/msg/Image',
          qos_profile: { history: 'keep_last', reliability: 'reliable', durability: 'volatile' },
          creation_conditions: [],
          provenance: { extraction_method: 'static_analysis', confidence: 1 },
        },
      ],
      subscriptions: [
        {
          id: 'sub1',
          topic_name: '/camera/info',
          message_type: 'sensor_msgs/msg/CameraInfo',
          qos_profile: { history: 'keep_last', reliability: 'reliable', durability: 'volatile' },
          creation_conditions: [],
          provenance: { extraction_method: 'static_analysis', confidence: 1 },
        },
      ],
      service_servers: [],
      service_clients: [],
      action_servers: [],
      action_clients: [],
      timers: [],
      parameters: [
        {
          id: 'param1',
          name: 'enabled',
          type: 'bool',
          default_value: true,
          creation_conditions: [],
          provenance: { extraction_method: 'static_analysis', confidence: 1 },
        },
      ],
      provenance: { extraction_method: 'static_analysis', confidence: 1 },
    };

    const allImpls = new Map<string, NodeImplementation>([['sensor_pkg/camera_node', nodeImpl]]);
    const nodesResult = instantiateNodes(interpreted, allImpls, 'configA');
    const commResult = instantiateCommunication(interpreted, nodesResult.nodeImplMap, 'configA');
    applyRemappings(commResult.publications, commResult.subscriptions, interpreted, 'configA');

    expect(commResult.publications).toHaveLength(1);
    expect(commResult.publications[0].topic_name).toBe('/camera/image_raw');
    expect(commResult.subscriptions).toHaveLength(1);
    expect(commResult.parameters).toHaveLength(1);
    expect(commResult.parameters[0].value).toBe(true);
  });
});
