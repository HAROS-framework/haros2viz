import { useMemo } from 'react';
import { useConfigurationStore } from '../store/configurationStore';
import { useModelStore } from '../store/modelStore';
import {
  graphDataFromRuntime,
  graphDataFromResolution,
  hasPreResolvedData,
} from '../utils/graphConverters';
import type { DiffMap, GraphData } from '../types/graph';
import type { Model } from '../types/model';
import type { ResolutionOutput, DiffStatus } from '../resolver/types';

function arraysEqual(left: readonly string[], right: readonly string[]) {
  if (left.length !== right.length) return false;
  for (let index = 0; index < left.length; index += 1) {
    if (left[index] !== right[index]) return false;
  }
  return true;
}

function compareNodeFields(left: ResolutionOutput['nodes'][number], right: ResolutionOutput['nodes'][number]): string[] {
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

function compareTopicFields(left: ResolutionOutput['topics'][number], right: ResolutionOutput['topics'][number]): string[] {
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
  baseConfigId: string | null,
  compareConfigId: string | null
): DiffMap {
  const model = useModelStore((s) => s.model);
  const resolvedConfigs = useConfigurationStore((s) => s.resolvedConfigs);

  return useMemo((): DiffMap => {
    if (!baseConfigId || !compareConfigId || !model) return new Map();
    if (baseConfigId === compareConfigId) {
      const gd = getGraphData(model, resolvedConfigs, baseConfigId);
      if (!gd) return new Map();
      const map: DiffMap = new Map();
      for (const n of gd.nodes) map.set(n.id, 'unchanged');
      for (const t of gd.topics) map.set(t.id, 'unchanged');
      return map;
    }

    const base = getGraphData(model, resolvedConfigs, baseConfigId);
    const compare = getGraphData(model, resolvedConfigs, compareConfigId);
    if (!base || !compare) return new Map();

    const map: DiffMap = new Map();
    const baseNodeIds = new Set(base.nodes.map((n) => n.id));
    const compareNodeIds = new Set(compare.nodes.map((n) => n.id));
    const baseTopicIds = new Set(base.topics.map((t) => t.id));
    const compareTopicIds = new Set(compare.topics.map((t) => t.id));

    for (const id of baseNodeIds) {
      map.set(id, compareNodeIds.has(id) ? 'unchanged' : 'removed');
    }
    for (const id of compareNodeIds) {
      if (!baseNodeIds.has(id)) map.set(id, 'added');
    }

    for (const id of baseTopicIds) {
      map.set(id, compareTopicIds.has(id) ? 'unchanged' : 'removed');
    }
    for (const id of compareTopicIds) {
      if (!baseTopicIds.has(id)) map.set(id, 'added');
    }

    return map;
  }, [baseConfigId, compareConfigId, model, resolvedConfigs]);
}

function getGraphData(
  model: Model | null,
  resolvedConfigs: Record<string, unknown>,
  configId: string
): GraphData | null {
  if (!model) return null;
  const cached = resolvedConfigs[configId];
  if (cached) return graphDataFromResolution(cached as Parameters<typeof graphDataFromResolution>[0]);
  if (hasPreResolvedData(model, configId)) return graphDataFromRuntime(model, configId);
  return null;
}
