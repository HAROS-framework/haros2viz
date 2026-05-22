import { useEffect, useMemo } from 'react';
import { useModelStore } from '../store/modelStore';
import { useConfigurationStore } from '../store/configurationStore';
import { resolveConfiguration } from '../resolver/configurationResolver';
import type { ResolutionOutput } from '../resolver/types';
import type { ExecutionConfiguration } from '../types/layer3';

export function useResolved(configId: string): ResolutionOutput | null {
  const model = useModelStore((state) => state.model);
  const userConfigs = useConfigurationStore((state) => state.userConfigs);
  const resolved = useConfigurationStore(
    (state) => state.resolvedConfigs[configId]
  ) as ResolutionOutput | undefined;
  const storeResolution = useConfigurationStore((state) => state.storeResolution);

  const config = useMemo<ExecutionConfiguration | null>(() => {
    if (!model && userConfigs.length === 0) return null;

    const modelConfig = model?.execution_configurations.find(
      (candidate) => candidate.id === configId
    );
    if (modelConfig) return modelConfig;

    return userConfigs.find((candidate) => candidate.id === configId) ?? null;
  }, [configId, model, userConfigs]);

  const output = useMemo<ResolutionOutput | null>(() => {
    if (!model || !config) return null;
    if (resolved) return resolved;
    return resolveConfiguration(config, model);
  }, [config, model, resolved]);

  useEffect(() => {
    if (output && !resolved) {
      storeResolution(configId, output);
    }
  }, [configId, output, resolved, storeResolution]);

  return output;
}
