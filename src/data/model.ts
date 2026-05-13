import type { Model } from '../types'

export const MODEL: Model = {
  meta: {
    project: 'my_robot_system',
    ros_distro: 'iron',
    extracted: '2025-12-08T14:30:00Z'
  },
  launch_descriptions: [
    {
      id: 'launch_desc_main',
      launch_file_id: 'launch/main.launch.py',
      format: 'python',
      launch_sequence: [
        'la:file_main:a3f5e2b4#0',
        'la:file_main:c1d2e3f4#0',
        'la:file_main:7c8a1e3f#0',
        'la:file_main:2d9e4f1a#0',
        'la:file_main:8b3c5e9f#0'
      ],
      actions: {
        'la:file_main:a3f5e2b4#0': {
          id: 'la:file_main:a3f5e2b4#0',
          action_type: 'declare_argument',
          name: 'use_camera',
          default_value: { type: 'literal', value: 'true' },
          description: 'Enable camera sensor',
          choices: ['true', 'false'],
          conditions: [],
          provenance: {
            extraction_method: 'static_analysis',
            confidence: 1.0,
            source_location: {
              file_path: 'launch/main.launch.py',
              line_start: 10
            }
          }
        },
        'la:file_main:c1d2e3f4#0': {
          id: 'la:file_main:c1d2e3f4#0',
          action_type: 'declare_argument',
          name: 'robot_namespace',
          default_value: { type: 'literal', value: '/robot' },
          description: 'Top-level robot namespace',
          conditions: [],
          provenance: {
            extraction_method: 'static_analysis',
            confidence: 1.0,
            source_location: {
              file_path: 'launch/main.launch.py',
              line_start: 12
            }
          }
        },
        'la:file_main:7c8a1e3f#0': {
          id: 'la:file_main:7c8a1e3f#0',
          action_type: 'node',
          package: { type: 'literal', value: 'sensor_pkg' },
          executable: { type: 'literal', value: 'camera_node' },
          name: { type: 'literal', value: 'camera_driver' },
          namespace: { type: 'argument_reference', argument_name: 'robot_namespace' },
          parameters: {
            frame_rate: { type: 'literal', value: 30 },
            resolution: { type: 'argument_reference', argument_name: 'camera_res' }
          },
          conditions: [[ 'eq', [ 'launch_arg_get', 'use_camera' ], 'true' ]],
          provenance: {
            extraction_method: 'static_analysis',
            confidence: 0.95,
            source_location: {
              file_path: 'launch/main.launch.py',
              line_start: 15
            }
          }
        },
        'la:file_main:2d9e4f1a#0': {
          id: 'la:file_main:2d9e4f1a#0',
          action_type: 'include',
          included_launch_id: 'launch_desc_sensors',
          argument_mappings: {
            use_sensors: { type: 'argument_reference', argument_name: 'use_camera' },
            camera_fps: { type: 'literal', value: 30 }
          },
          conditions: [[ 'feature_selected', 'sensors' ]],
          provenance: {
            extraction_method: 'static_analysis',
            confidence: 0.95,
            source_location: {
              file_path: 'launch/main.launch.py',
              line_start: 23
            }
          }
        },
        'la:file_main:8b3c5e9f#0': {
          id: 'la:file_main:8b3c5e9f#0',
          action_type: 'group',
          namespace: { type: 'literal', value: '/debug' },
          set_parameters: {
            use_sim_time: { type: 'literal', value: true }
          },
          children: ['la:file_main:1a2b3c4d#0', 'la:file_main:5e6f7g8h#0'],
          conditions: [[ 'eq', [ 'launch_arg_get', 'debug' ], 'true' ]],
          provenance: {
            extraction_method: 'static_analysis',
            confidence: 0.88,
            source_location: {
              file_path: 'launch/main.launch.py',
              line_start: 30
            }
          },
          _children: {
            'la:file_main:1a2b3c4d#0': {
              id: 'la:file_main:1a2b3c4d#0',
              action_type: 'node',
              package: { type: 'literal', value: 'debug_tools' },
              executable: { type: 'literal', value: 'monitor' },
              name: { type: 'literal', value: 'system_monitor' },
              conditions: [],
              provenance: {
                extraction_method: 'static_analysis',
                confidence: 0.90,
                source_location: {
                  file_path: 'launch/main.launch.py',
                  line_start: 33
                }
              }
            },
            'la:file_main:5e6f7g8h#0': {
              id: 'la:file_main:5e6f7g8h#0',
              action_type: 'set_parameter',
              name: 'log_level',
              value: { type: 'literal', value: 'debug' },
              target_scope: 'local',
              conditions: [],
              provenance: {
                extraction_method: 'static_analysis',
                confidence: 1.0,
                source_location: {
                  file_path: 'launch/main.launch.py',
                  line_start: 36
                }
              }
            }
          }
        }
      }
    },
    {
      id: 'launch_desc_sensors',
      launch_file_id: 'launch/sensors.launch.py',
      format: 'python',
      launch_sequence: [
        'la:file_sens:b1c2d3e4#0',
        'la:file_sens:9d8c7b6a#0',
        'la:file_sens:f0e1d2c3#0',
        'la:file_sens:aa11bb22#0'
      ],
      actions: {
        'la:file_sens:b1c2d3e4#0': {
          id: 'la:file_sens:b1c2d3e4#0',
          action_type: 'declare_argument',
          name: 'use_sensors',
          default_value: { type: 'literal', value: 'true' },
          conditions: [],
          provenance: {
            extraction_method: 'static_analysis',
            confidence: 1.0,
            source_location: {
              file_path: 'launch/sensors.launch.py',
              line_start: 8
            }
          }
        },
        'la:file_sens:9d8c7b6a#0': {
          id: 'la:file_sens:9d8c7b6a#0',
          action_type: 'push_namespace',
          namespace: { type: 'literal', value: '/sensors' },
          children: ['la:file_sens:aa11bb22#0'],
          conditions: [[ 'eq', [ 'launch_arg_get', 'use_sensors' ], 'true' ]],
          provenance: {
            extraction_method: 'static_analysis',
            confidence: 1.0,
            source_location: {
              file_path: 'launch/sensors.launch.py',
              line_start: 11
            }
          },
          _children: {
            'la:file_sens:aa11bb22#0': {
              id: 'la:file_sens:aa11bb22#0',
              action_type: 'node',
              package: { type: 'literal', value: 'sensor_pkg' },
              executable: { type: 'literal', value: 'lidar_node' },
              name: { type: 'literal', value: 'lidar_driver' },
              namespace: { type: 'literal', value: '/sensors/lidar' },
              parameters: {
                scan_rate: { type: 'argument_reference', argument_name: 'lidar_freq' }
              },
              conditions: [],
              provenance: {
                extraction_method: 'static_analysis',
                confidence: 0.92,
                source_location: {
                  file_path: 'launch/sensors.launch.py',
                  line_start: 14
                }
              }
            }
          }
        },
        'la:file_sens:f0e1d2c3#0': {
          id: 'la:file_sens:f0e1d2c3#0',
          action_type: 'node',
          package: { type: 'literal', value: 'nav2_pkg' },
          executable: { type: 'literal', value: 'controller_server' },
          name: { type: 'argument_reference', argument_name: 'controller_name' },
          namespace: { type: 'literal', value: '/navigation' },
          conditions: [[ 'and', [ 'eq', [ 'launch_arg_get', 'use_sensors' ], 'true' ], [ 'feature_selected', 'navigation' ] ]],
          provenance: {
            extraction_method: 'heuristic',
            confidence: 0.65,
            source_location: {
              file_path: 'launch/sensors.launch.py',
              line_start: 22
            }
          }
        },
        'la:file_sens:aa11bb22#0': {
          id: 'la:file_sens:aa11bb22#0',
          _skip_top_level: true,
          action_type: 'node'
        }
      }
    }
  ],
  issues: [
    {
      id: 'issue_type_mismatch_001',
      severity: 'critical',
      category: 'communication',
      description: "Topic message type mismatch: /sensors/imu publisher emits sensor_msgs/msg/Imu but subscriber expects geometry_msgs/msg/Vector3. System will crash at runtime.",
      affected_entities: [
        { type: 'publication', id: 'pub_imu_data' },
        { type: 'subscription', id: 'sub_imu_consumer' }
      ],
      location: { file_path: 'src/imu_node.cpp', line_start: 67 },
      analysis_tool: 'haros_type_checker',
      analysis_timestamp: '2025-12-08T14:30:00Z',
      execution_configuration_id: 'config_production',
      metadata: {
        publisher_type: 'sensor_msgs/msg/Imu',
        subscriber_type: 'geometry_msgs/msg/Vector3'
      }
    },
    {
      id: 'issue_qos_001',
      severity: 'error',
      category: 'communication',
      description: 'QoS incompatibility: publisher uses best_effort reliability but subscriber requires reliable. Messages may be silently dropped.',
      affected_entities: [
        { type: 'publication', id: 'pub_sensor_data' },
        { type: 'subscription', id: 'sub_critical_controller' }
      ],
      location: { file_path: 'src/sensor_node.cpp', line_start: 45 },
      analysis_tool: 'haros_qos_checker',
      analysis_timestamp: '2025-12-08T14:30:00Z',
      execution_configuration_id: 'config_production',
      metadata: {
        recommendation: 'Change publisher to reliable or subscriber to best_effort'
      }
    },
    {
      id: 'issue_deadlock_001',
      severity: 'error',
      category: 'architecture',
      description: 'Service call cycle detected: node_controller → node_planner → node_controller via /plan and /execute services. Potential deadlock under load.',
      affected_entities: [
        { type: 'node', id: 'node_controller' },
        { type: 'node', id: 'node_planner' },
        { type: 'service', id: 'srv_plan' }
      ],
      location: null,
      analysis_tool: 'haros_deadlock_detector',
      analysis_timestamp: '2025-12-08T14:30:00Z',
      execution_configuration_id: 'config_production'
    },
    {
      id: 'issue_orphan_002',
      severity: 'warning',
      category: 'architecture',
      description: "Publisher on topic '/debug/internal_state' has no subscribers in config_production. May indicate unused code or a missing component.",
      affected_entities: [
        { type: 'publication', id: 'pub_debug_state' },
        { type: 'topic', id: 'topic_debug_state' }
      ],
      location: { file_path: 'src/controller.cpp', line_start: 120 },
      analysis_tool: 'haros_orphan_detector',
      analysis_timestamp: '2025-12-08T14:30:00Z',
      execution_configuration_id: 'config_production'
    },
    {
      id: 'issue_rate_003',
      severity: 'warning',
      category: 'timing',
      description: "Timer period 33ms (≈30 Hz) on /sensors/camera_driver may not satisfy the downstream rate requirement of 50 Hz declared on sub_image_processor.",
      affected_entities: [
        { type: 'timer', id: 'timerd:node_impl_camera:publish' },
        { type: 'subscription', id: 'sub_image_processor' }
      ],
      location: { file_path: 'src/camera_node.cpp', line_start: 38 },
      analysis_tool: 'haros_rate_analyzer',
      analysis_timestamp: '2025-12-08T14:30:00Z',
      execution_configuration_id: 'config_production'
    },
    {
      id: 'issue_info_001',
      severity: 'info',
      category: 'standards_compliance',
      description: "Node name 'camera_Driver' contains uppercase letters. ROS 2 naming convention recommends snake_case for node names.",
      affected_entities: [{ type: 'node', id: 'node_camera_driver' }],
      location: { file_path: 'launch/main.launch.py', line_start: 15 },
      analysis_tool: 'haros_conventions',
      analysis_timestamp: '2025-12-08T14:30:00Z',
      execution_configuration_id: null
    }
  ]
}
