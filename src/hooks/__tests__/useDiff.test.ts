import { describe, expect, it } from 'vitest';
import { computeResolutionDiff } from '../useDiff';
import type { ResolutionOutput } from '../../resolver/types';

const provenance = { extraction_method: 'static_analysis' as const, confidence: 1 };
const qosProfile = {
  history: 'keep_last' as const,
  reliability: 'reliable' as const,
  durability: 'volatile' as const,
};

describe('computeResolutionDiff', () => {
  it('returns an empty map when no outputs are provided', () => {
    const diff = computeResolutionDiff(null, null);
    expect(diff.size).toBe(0);
  });

  it('reports nodes as added and removed', () => {
    const left: ResolutionOutput = {
      configurationId: 'left',
      nodes: [
        {
          id: 'node-left',
          canonical_name: '/left_node',
          package: 'pkg',
          executable: 'exe',
          node_type: 'standard',
          language: 'cpp',
          parameters: [],
          provenance,
        },
      ],
      publications: [],
      subscriptions: [],
      topics: [],
      timers: [],
      parameters: [],
      resolutionIssues: [],
    };

    const right: ResolutionOutput = {
      configurationId: 'right',
      nodes: [
        {
          id: 'node-right',
          canonical_name: '/right_node',
          package: 'pkg',
          executable: 'exe',
          node_type: 'standard',
          language: 'cpp',
          parameters: [],
          provenance,
        },
      ],
      publications: [],
      subscriptions: [],
      topics: [],
      timers: [],
      parameters: [],
      resolutionIssues: [],
    };

    const diff = computeResolutionDiff(left, right);
    expect(diff.get('node:/left_node')).toEqual({ status: 'removed' });
    expect(diff.get('node:/right_node')).toEqual({ status: 'added' });
  });

  it('detects changed topic message_type', () => {
    const base: ResolutionOutput = {
      configurationId: 'base',
      nodes: [],
      publications: [],
      subscriptions: [],
      topics: [
        {
          id: 'topic-1',
          name: '/camera',
          message_type: 'sensor_msgs/msg/Image',
          publishers: ['pub1'],
          subscribers: [],
          qos_profile: qosProfile,
          provenance,
        },
      ],
      timers: [],
      parameters: [],
      resolutionIssues: [],
    };

    const changed: ResolutionOutput = {
      configurationId: 'changed',
      nodes: [],
      publications: [],
      subscriptions: [],
      topics: [
        {
          id: 'topic-1',
          name: '/camera',
          message_type: 'sensor_msgs/msg/CompressedImage',
          publishers: ['pub1'],
          subscribers: [],
          qos_profile: qosProfile,
          provenance,
        },
      ],
      timers: [],
      parameters: [],
      resolutionIssues: [],
    };

    const diff = computeResolutionDiff(base, changed);
    expect(diff.get('topic:/camera')).toEqual({
      status: 'changed',
      changedFields: ['message_type'],
    });
  });
});
