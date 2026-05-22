import { describe, expect, it } from 'vitest';
import { interpretLaunchDescription } from '../launchInterpreter';
import type { LaunchDescription } from '../../types/layer2';
import type { ScopeContext } from '../types';

describe('interpretLaunchDescription', () => {
  it('resolves declare_argument defaults and includes conditionally true nodes', () => {
    const descriptions = new Map<string, LaunchDescription>();
    descriptions.set('top', {
      id: 'top',
      launch_file_id: 'top.launch.py',
      format: 'python',
      actions: {
        arg1: {
          id: 'arg1',
          action_type: 'declare_argument',
          name: 'use_camera',
          default_value: { type: 'literal', value: 'true' },
          conditions: [],
          provenance: { extraction_method: 'static_analysis', confidence: 1 },
        },
        node1: {
          id: 'node1',
          action_type: 'node',
          package: { type: 'literal', value: 'sensor_pkg' },
          executable: { type: 'literal', value: 'camera_node' },
          name: { type: 'literal', value: 'camera_driver' },
          namespace: { type: 'literal', value: '' },
          conditions: [['eq', ['launch_arg_get', 'use_camera'], 'true']],
          provenance: { extraction_method: 'static_analysis', confidence: 1 },
        },
      },
      launch_sequence: ['arg1', 'node1'],
      provenance: { extraction_method: 'static_analysis', confidence: 1 },
    });

    const scope: ScopeContext = {
      namespaceStack: [],
      parameters: {},
      argumentValues: {},
    };

    const result = interpretLaunchDescription('top', descriptions, scope);

    expect(result).toHaveLength(1);
    expect(result[0].resolvedName).toBe('camera_driver');
    expect(result[0].resolvedNamespace).toBe('/');
  });

  it('excludes nodes when a launch_arg_get condition is false', () => {
    const descriptions = new Map<string, LaunchDescription>();
    descriptions.set('top', {
      id: 'top',
      launch_file_id: 'top.launch.py',
      format: 'python',
      actions: {
        node1: {
          id: 'node1',
          action_type: 'node',
          package: { type: 'literal', value: 'sensor_pkg' },
          executable: { type: 'literal', value: 'camera_node' },
          conditions: [['eq', ['launch_arg_get', 'use_camera'], 'true']],
          provenance: { extraction_method: 'static_analysis', confidence: 1 },
        },
      },
      launch_sequence: ['node1'],
      provenance: { extraction_method: 'static_analysis', confidence: 1 },
    });

    const scope: ScopeContext = {
      namespaceStack: [],
      parameters: {},
      argumentValues: { use_camera: 'false' },
    };

    const result = interpretLaunchDescription('top', descriptions, scope);

    expect(result).toHaveLength(0);
  });

  it('resolves include argument mappings into the included launch description', () => {
    const descriptions = new Map<string, LaunchDescription>();
    descriptions.set('included', {
      id: 'included',
      launch_file_id: 'included.launch.py',
      format: 'python',
      actions: {
        node2: {
          id: 'node2',
          action_type: 'node',
          package: { type: 'literal', value: 'pkg2' },
          executable: { type: 'literal', value: 'included_node' },
          conditions: [['eq', ['launch_arg_get', 'included_arg'], 'mapped']],
          provenance: { extraction_method: 'static_analysis', confidence: 1 },
        },
      },
      launch_sequence: ['node2'],
      provenance: { extraction_method: 'static_analysis', confidence: 1 },
    });

    descriptions.set('top', {
      id: 'top',
      launch_file_id: 'top.launch.py',
      format: 'python',
      actions: {
        include1: {
          id: 'include1',
          action_type: 'include',
          included_launch_id: 'included',
          argument_mappings: {
            included_arg: { type: 'literal', value: 'mapped' },
          },
          conditions: [],
          provenance: { extraction_method: 'static_analysis', confidence: 1 },
        },
      },
      launch_sequence: ['include1'],
      provenance: { extraction_method: 'static_analysis', confidence: 1 },
    });

    const scope: ScopeContext = {
      namespaceStack: [],
      parameters: {},
      argumentValues: {},
    };

    const result = interpretLaunchDescription('top', descriptions, scope);

    expect(result).toHaveLength(1);
    expect(result[0].resolvedExecutable).toBe('included_node');
    expect(result[0].resolvedPackage).toBe('pkg2');
  });

  it('applies group namespace and set_parameters to nested nodes', () => {
    const descriptions = new Map<string, LaunchDescription>();
    descriptions.set('top', {
      id: 'top',
      launch_file_id: 'top.launch.py',
      format: 'python',
      actions: {
        group1: {
          id: 'group1',
          action_type: 'group',
          children: ['node3'],
          namespace: { type: 'literal', value: 'sensors' },
          set_parameters: {
            frequency: { type: 'literal', value: 20 },
          },
          conditions: [],
          provenance: { extraction_method: 'static_analysis', confidence: 1 },
        },
        node3: {
          id: 'node3',
          action_type: 'node',
          package: { type: 'literal', value: 'sensor_pkg' },
          executable: { type: 'literal', value: 'timer_node' },
          parameters: {
            frequency: { type: 'expression', expression: ['param_get', 'frequency'] },
          },
          conditions: [],
          provenance: { extraction_method: 'static_analysis', confidence: 1 },
        },
      },
      launch_sequence: ['group1'],
      provenance: { extraction_method: 'static_analysis', confidence: 1 },
    });

    const scope: ScopeContext = {
      namespaceStack: [],
      parameters: {},
      argumentValues: {},
    };

    const result = interpretLaunchDescription('top', descriptions, scope);

    expect(result).toHaveLength(1);
    expect(result[0].resolvedNamespace).toBe('/sensors');
    expect(result[0].resolvedParameters.frequency).toBe(20);
  });
});
