import { useMemo } from 'react';
import type { ResolutionOutput, DiffStatus } from '../resolver/types';
import type { Node } from '../types/layer4';
import type { Topic } from '../types/layer5';

function arraysEqual(left: readonly string[], right: readonly string[]) {
  if (left.length !== right.length) return false;
  for (let index = 0; index < left.length; index += 1) {
    if (left[index] !== right[index]) return false;
  }
  return true;
}

function compareNodeFields(left: Node, right: Node): string[] {
  const changedFields: string[] = [];
  if (left.package !== right.package) changedFields.push('package');
  if (left.executable !== right.executable) changedFields.push('executable');
  if (left.node_type !== right.node_type) changedFields.push('node_type');
  if (left.language !== right.language) changedFields.push('language');
  if (left.canonical_name !== right.canonical_name) changedFields.push('canonical_name');
  if (JSON.stringify(left.parameters) !== JSON.stringify(right.parameters)) {
    changedFields.push('parameters');
  }
  return changedFields;
}

function compareTopicFields(left: Topic, right: Topic): string[] {
  const changedFields: string[] = [];
  if (left.message_type !== right.message_type) changedFields.push('message_type');
  if (!arraysEqual([...left.publishers].sort(), [...right.publishers].sort())) {
    changedFields.push('publishers');
  }
  if (!arraysEqual([...left.subscribers].sort(), [...right.subscribers].sort())) {
    changedFields.push('subscribers');
  }
  if (JSON.stringify(left.qos_profile) !== JSON.stringify(right.qos_profile)) {
    changedFields.push('qos_profile');
  }
  return changedFields;
}

export function computeResolutionDiff(
  left: ResolutionOutput | null,
  right: ResolutionOutput | null
): Map<string, DiffStatus> {
  const diffMap = new Map<string, DiffStatus>();

  const leftNodes = new Map(left?.nodes.map((item) => [item.canonical_name, item]));
  const rightNodes = new Map(right?.nodes.map((item) => [item.canonical_name, item]));

  for (const [canonicalName, leftNode] of leftNodes.entries()) {
    const key = `node:${canonicalName}`;
    const rightNode = rightNodes.get(canonicalName);
    if (!rightNode) {
      diffMap.set(key, { status: 'removed' });
      continue;
    }

    const changedFields = compareNodeFields(leftNode, rightNode);
    diffMap.set(
      key,
      changedFields.length > 0
        ? { status: 'changed', changedFields }
        : { status: 'unchanged' }
    );
  }

  for (const canonicalName of rightNodes.keys()) {
    const key = `node:${canonicalName}`;
    if (!leftNodes.has(canonicalName)) {
      diffMap.set(key, { status: 'added' });
    }
  }

  const leftTopics = new Map(left?.topics.map((item) => [item.name, item]));
  const rightTopics = new Map(right?.topics.map((item) => [item.name, item]));

  for (const [topicName, leftTopic] of leftTopics.entries()) {
    const key = `topic:${topicName}`;
    const rightTopic = rightTopics.get(topicName);
    if (!rightTopic) {
      diffMap.set(key, { status: 'removed' });
      continue;
    }

    const changedFields = compareTopicFields(leftTopic, rightTopic);
    diffMap.set(
      key,
      changedFields.length > 0
        ? { status: 'changed', changedFields }
        : { status: 'unchanged' }
    );
  }

  for (const topicName of rightTopics.keys()) {
    const key = `topic:${topicName}`;
    if (!leftTopics.has(topicName)) {
      diffMap.set(key, { status: 'added' });
    }
  }

  return diffMap;
}

export function useDiff(
  left: ResolutionOutput | null,
  right: ResolutionOutput | null
): Map<string, DiffStatus> {
  return useMemo(() => computeResolutionDiff(left, right), [left, right]);
}
