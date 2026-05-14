/**
 * Convenience hook for reading from modelStore
 */

import { useModelStore } from '../store/modelStore';

export function useModel() {
  return useModelStore((state) => state.model);
}

export function useLoadModel() {
  return useModelStore((state) => state.loadModel);
}

export function useClearModel() {
  return useModelStore((state) => state.clearModel);
}
