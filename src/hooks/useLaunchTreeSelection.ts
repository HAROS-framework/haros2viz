import { useCallback } from 'react';
import { useUIStore } from '../store/uiStore';

export function useLaunchTreeSelection() {
  const selectedActionId = useUIStore((s) => s.selectedActionId);
  const selectAction = useCallback((id: string | null) => {
    useUIStore.getState().selectAction(id);
  }, []);

  return { selectedActionId, selectAction } as const;
}

export default useLaunchTreeSelection;
