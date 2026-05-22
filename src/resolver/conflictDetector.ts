import type { Node } from '../types/layer4';
import type { Topic } from '../types/layer5';
import type { ResolutionIssue } from './types';

export function detectDuplicateCanonicalNodeNames(
  nodes: Node[],
  configId: string
): ResolutionIssue[] {
  const byName = new Map<string, string[]>();

  for (const node of nodes) {
    const list = byName.get(node.canonical_name) ?? [];
    list.push(node.id);
    byName.set(node.canonical_name, list);
  }

  const issues: ResolutionIssue[] = [];
  for (const [canonicalName, nodeIds] of byName.entries()) {
    if (nodeIds.length <= 1) continue;

    issues.push({
      id: `issue:${configId}:duplicate_node:${canonicalName}`,
      type: 'duplicate_node',
      message: `Duplicate canonical node name ${canonicalName}`,
      severity: 'warning',
      details: { canonicalName, nodeIds },
    });
  }

  return issues;
}

export function detectTopicCollisions(
  topics: Topic[],
  configId: string
): ResolutionIssue[] {
  const byName = new Map<string, Set<string>>();
  const byKey = new Map<string, Topic>();

  for (const topic of topics) {
    const key = topic.name;
    const types = byName.get(key) ?? new Set<string>();
    types.add(topic.message_type);
    byName.set(key, types);
    byKey.set(`${key}||${topic.message_type}`, topic);
  }

  const issues: ResolutionIssue[] = [];
  for (const [name, types] of byName.entries()) {
    if (types.size <= 1) continue;

    issues.push({
      id: `issue:${configId}:topic_collision:${name}`,
      type: 'other',
      message: `Topic ${name} is used with multiple message types: ${[...types].join(', ')}`,
      severity: 'error',
      details: { topicName: name, messageTypes: [...types] },
    });
  }

  return issues;
}
