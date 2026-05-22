import { describe, expect, it } from 'vitest';
import { resolveConfiguration } from '../configurationResolver';

const baseModel = {
  metamodel_version: '1.0',
  project_name: 'test_project',
  extraction_timestamp: '2026-05-22T00:00:00Z',
  workspaces: [],
  node_implementations: [
    {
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
      subscriptions: [],
      service_servers: [],
      service_clients: [],
      action_servers: [],
      action_clients: [],
      timers: [],
      parameters: [],
      provenance: { extraction_method: 'static_analysis', confidence: 1 },
    },
  ],
  launch_descriptions: [
    {
      id: 'launch1',
      launch_file_id: 'launch/launch1.py',
      format: 'python',
      actions: {
        node1: {
          id: 'node1',
          action_type: 'node',
          package: { type: 'literal', value: 'sensor_pkg' },
          executable: { type: 'literal', value: 'camera_node' },
          name: { type: 'literal', value: 'camera_driver' },
          namespace: { type: 'literal', value: 'sensors' },
          conditions: [],
          provenance: { extraction_method: 'static_analysis', confidence: 1 },
        },
      },
      launch_sequence: ['node1'],
      provenance: { extraction_method: 'static_analysis', confidence: 1 },
    },
  ],
  execution_configurations: [],
  runtime: {
    nodes: [],
    publications: [],
    subscriptions: [],
    timers: [],
    parameters: [],
    topics: [],
  },
  issues: [],
  metrics: [],
  verification_results: [],
};

describe('resolveConfiguration', () => {
  it('returns empty resolved output for a configuration with no commands', () => {
    const config = {
      id: 'config-empty',
      name: 'empty',
      execution_commands: [],
    };

    const result = resolveConfiguration(config, baseModel as any);

    expect(result.configurationId).toBe('config-empty');
    expect(result.nodes).toHaveLength(0);
    expect(result.publications).toHaveLength(0);
    expect(result.subscriptions).toHaveLength(0);
    expect(result.topics).toHaveLength(0);
    expect(result.resolutionIssues).toHaveLength(0);
  });

  it('resolves a launch command into nodes, publications, and topics', () => {
    const config = {
      id: 'config-launch',
      name: 'launch',
      execution_commands: [
        {
          type: 'launch',
          launch_file: 'launch1',
          arguments: {},
        },
      ],
      global_parameter_values: {},
    };

    const result = resolveConfiguration(config as any, baseModel as any);

    expect(result.nodes).toHaveLength(1);
    expect(result.nodes[0].canonical_name).toBe('/sensors/camera_driver');
    expect(result.publications).toHaveLength(1);
    expect(result.subscriptions).toHaveLength(0);
    expect(result.topics).toHaveLength(1);
    expect(result.topics[0].name).toBe('/image_raw');
    expect(result.topics[0].publishers).toEqual(['pub:node:config-launch:node1:pub1']);
  });

  it('reports a missing launch description when the command refers to an unknown file', () => {
    const config = {
      id: 'config-missing',
      name: 'missing',
      execution_commands: [
        {
          type: 'launch',
          launch_file: 'missing_launch',
        },
      ],
    };

    const result = resolveConfiguration(config as any, baseModel as any);

    expect(result.nodes).toHaveLength(0);
    expect(result.resolutionIssues.some((issue) => issue.type === 'missing_implementation')).toBe(true);
  });
});
