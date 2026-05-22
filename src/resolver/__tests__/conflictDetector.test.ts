import { describe, expect, it } from 'vitest';
import { detectDuplicateCanonicalNodeNames, detectTopicCollisions } from '../conflictDetector';

describe('conflictDetector', () => {
  it('detects duplicate canonical node names', () => {
    const nodes = [
      { id: 'node:configA:1', canonical_name: '/sensor/camera' },
      { id: 'node:configA:2', canonical_name: '/sensor/camera' },
      { id: 'node:configA:3', canonical_name: '/sensor/lidar' },
    ];

    const issues = detectDuplicateCanonicalNodeNames(nodes as any, 'configA');

    expect(issues).toHaveLength(1);
    expect(issues[0].type).toBe('duplicate_node');
    expect(issues[0].details).toEqual({ canonicalName: '/sensor/camera', nodeIds: ['node:configA:1', 'node:configA:2'] });
  });

  it('returns no issues when node canonical names are unique', () => {
    const nodes = [
      { id: 'node:configA:1', canonical_name: '/sensor/camera' },
      { id: 'node:configA:2', canonical_name: '/sensor/lidar' },
    ];

    const issues = detectDuplicateCanonicalNodeNames(nodes as any, 'configA');

    expect(issues).toHaveLength(0);
  });

  it('detects topic collisions across different message types', () => {
    const topics = [
      { id: 'topic:1', name: '/shared', message_type: 'type/A', publishers: [], subscribers: [], qos_profile: { history: 'keep_last', reliability: 'reliable', durability: 'volatile' }, provenance: { extraction_method: 'static_analysis', confidence: 1 } },
      { id: 'topic:2', name: '/shared', message_type: 'type/B', publishers: [], subscribers: [], qos_profile: { history: 'keep_last', reliability: 'reliable', durability: 'volatile' }, provenance: { extraction_method: 'static_analysis', confidence: 1 } },
    ];

    const issues = detectTopicCollisions(topics as any, 'configA');

    expect(issues).toHaveLength(1);
    expect(issues[0].message).toContain('/shared');
    expect(issues[0].severity).toBe('error');
  });

  it('returns no issues when topic names are unique or same type', () => {
    const topics = [
      { id: 'topic:1', name: '/camera/image', message_type: 'sensor_msgs/msg/Image', publishers: [], subscribers: [], qos_profile: { history: 'keep_last', reliability: 'reliable', durability: 'volatile' }, provenance: { extraction_method: 'static_analysis', confidence: 1 } },
      { id: 'topic:2', name: '/camera/pose', message_type: 'geometry_msgs/msg/Pose', publishers: [], subscribers: [], qos_profile: { history: 'keep_last', reliability: 'reliable', durability: 'volatile' }, provenance: { extraction_method: 'static_analysis', confidence: 1 } },
      { id: 'topic:3', name: '/camera/image', message_type: 'sensor_msgs/msg/Image', publishers: [], subscribers: [], qos_profile: { history: 'keep_last', reliability: 'reliable', durability: 'volatile' }, provenance: { extraction_method: 'static_analysis', confidence: 1 } },
    ];

    const issues = detectTopicCollisions(topics as any, 'configA');

    expect(issues).toHaveLength(0);
  });
});
