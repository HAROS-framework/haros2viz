import { describe, expect, it } from 'vitest';
import { deriveTopics } from '../topicDeriver';

const baseProvenance = { extraction_method: 'static_analysis', confidence: 1 };

describe('deriveTopics', () => {
  it('groups publications and subscriptions by topic name and message type', () => {
    const publications = [
      {
        id: 'pub1',
        node_id: 'node1',
        topic_name: '/camera/image_raw',
        message_type: 'sensor_msgs/msg/Image',
        qos_profile: { history: 'keep_last', reliability: 'reliable', durability: 'volatile' },
        provenance: baseProvenance,
      },
      {
        id: 'pub2',
        node_id: 'node2',
        topic_name: '/camera/image_raw',
        message_type: 'sensor_msgs/msg/Image',
        qos_profile: { history: 'keep_last', reliability: 'reliable', durability: 'volatile' },
        provenance: baseProvenance,
      },
    ];

    const subscriptions = [
      {
        id: 'sub1',
        node_id: 'node3',
        topic_name: '/camera/image_raw',
        message_type: 'sensor_msgs/msg/Image',
        qos_profile: { history: 'keep_last', reliability: 'reliable', durability: 'volatile' },
        provenance: baseProvenance,
      },
      {
        id: 'sub2',
        node_id: 'node4',
        topic_name: '/camera/info',
        message_type: 'sensor_msgs/msg/CameraInfo',
        qos_profile: { history: 'keep_last', reliability: 'reliable', durability: 'volatile' },
        provenance: baseProvenance,
      },
    ];

    const topics = deriveTopics(publications, subscriptions, 'configA');

    expect(topics).toHaveLength(2);
    const imageTopic = topics.find((t) => t.name === '/camera/image_raw');
    const infoTopic = topics.find((t) => t.name === '/camera/info');

    expect(imageTopic).toBeDefined();
    expect(imageTopic?.publishers).toEqual(['pub1', 'pub2']);
    expect(imageTopic?.subscribers).toEqual(['sub1']);
    expect(imageTopic?.message_type).toBe('sensor_msgs/msg/Image');

    expect(infoTopic).toBeDefined();
    expect(infoTopic?.publishers).toEqual([]);
    expect(infoTopic?.subscribers).toEqual(['sub2']);
    expect(infoTopic?.message_type).toBe('sensor_msgs/msg/CameraInfo');
  });

  it('creates separate topics for same name with different message types', () => {
    const publications = [
      {
        id: 'pub1',
        node_id: 'node1',
        topic_name: '/shared',
        message_type: 'type/A',
        qos_profile: { history: 'keep_last', reliability: 'reliable', durability: 'volatile' },
        provenance: baseProvenance,
      },
    ];
    const subscriptions = [
      {
        id: 'sub1',
        node_id: 'node2',
        topic_name: '/shared',
        message_type: 'type/B',
        qos_profile: { history: 'keep_last', reliability: 'reliable', durability: 'volatile' },
        provenance: baseProvenance,
      },
    ];

    const topics = deriveTopics(publications, subscriptions, 'configB');

    expect(topics).toHaveLength(2);
    expect(topics.map((t) => t.message_type).sort()).toEqual(['type/A', 'type/B']);
  });
});
