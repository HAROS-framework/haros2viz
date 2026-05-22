import type { Publication, Subscription } from '../types/layer4';
import type { Topic } from '../types/layer5';
import type { ElementProvenance } from '../types/common';

interface TopicGroup {
  name: string;
  messageType: string;
  publisherIds: string[];
  subscriberIds: string[];
  provenance: ElementProvenance;
}

export function deriveTopics(
  publications: Publication[],
  subscriptions: Subscription[],
  configId: string
): Topic[] {
  const groups = new Map<string, TopicGroup>();

  const key = (name: string, type: string) => `${name}||${type}`;

  for (const pub of publications) {
    const groupKey = key(pub.topic_name, pub.message_type);
    const existing = groups.get(groupKey);
    if (existing) {
      existing.publisherIds.push(pub.id);
      continue;
    }

    groups.set(groupKey, {
      name: pub.topic_name,
      messageType: pub.message_type,
      publisherIds: [pub.id],
      subscriberIds: [],
      provenance: pub.provenance,
    });
  }

  for (const sub of subscriptions) {
    const groupKey = key(sub.topic_name, sub.message_type);
    const existing = groups.get(groupKey);
    if (existing) {
      existing.subscriberIds.push(sub.id);
      continue;
    }

    groups.set(groupKey, {
      name: sub.topic_name,
      messageType: sub.message_type,
      publisherIds: [],
      subscriberIds: [sub.id],
      provenance: sub.provenance,
    });
  }

  const topics: Topic[] = [];
  let index = 0;
  for (const group of groups.values()) {
    const topicId = `topic:${configId}:${index}`;
    topics.push({
      id: topicId,
      name: group.name,
      message_type: group.messageType,
      publishers: group.publisherIds,
      subscribers: group.subscriberIds,
      qos_profile: group.publisherIds.length > 0 ? publications.find((p) => p.id === group.publisherIds[0])!.qos_profile : subscriptions.find((s) => s.id === group.subscriberIds[0])!.qos_profile,
      provenance: group.provenance,
    });
    index += 1;
  }

  return topics;
}
