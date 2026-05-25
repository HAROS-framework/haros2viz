import { useMemo } from 'react';
import { useModelStore } from '../store/modelStore';
import { useConfigurationStore } from '../store/configurationStore';
import {
  hasPreResolvedData,
  graphDataFromRuntime,
  graphDataFromResolution,
} from '../utils/graphConverters';
import { resolveConfiguration } from '../resolver/configurationResolver';
import type { GraphData } from '../types/graph';

export type ResolvedState =
  | { status: 'no-config' }
  | { status: 'pre-resolved'; graphData: GraphData }
  | { status: 'cached'; graphData: GraphData }
  | { status: 'needs-compute' }
  | { status: 'error'; message: string };

export function useResolved(configId: string | null): ResolvedState {
  const model = useModelStore((s) => s.model);
  const resolvedConfigs = useConfigurationStore((s) => s.resolvedConfigs);

  return useMemo((): ResolvedState => {
    if (!configId || !model) return { status: 'no-config' };

    if (resolvedConfigs[configId]) {
      return {
        status: 'cached',
        graphData: graphDataFromResolution(resolvedConfigs[configId]),
      };
    }

    if (hasPreResolvedData(model, configId)) {
      return {
        status: 'pre-resolved',
        graphData: graphDataFromRuntime(model, configId),
      };
    }

    return { status: 'needs-compute' };
  }, [configId, model, resolvedConfigs]);
}

export function useComputeConfig(): (configId: string) => Promise<void> {
  const model = useModelStore((s) => s.model);
  const userConfigs = useConfigurationStore((s) => s.userConfigs);
  const storeResolution = useConfigurationStore((s) => s.storeResolution);

  return async (configId: string) => {
    if (!model) throw new Error('No model loaded');

    const allConfigs = [...(userConfigs ?? [])];
    const config =
      model.execution_configurations.find((c) => c.id === configId) ??
      allConfigs.find((c) => c.id === configId);

    if (!config) throw new Error(`Configuration not found: ${configId}`);

    const result = resolveConfiguration(config, model);
    storeResolution(configId, result);
  };
}
