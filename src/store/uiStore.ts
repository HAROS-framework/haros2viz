/**
 * Zustand store for ephemeral UI state
 * Navigation, modals, filters — never persisted
 */

import { create } from 'zustand';

export type CodebaseLevel =
  | { type: 'workspace' }
  | { type: 'package'; packageId: string }
  | { type: 'launch'; packageId: string; launchDescId: string }
  | { type: 'nodeImpl'; packageId: string; nodeImplId: string };

export type ActiveModal =
  | { type: 'add-to-config'; launchDescId: string }
  | { type: 'package-deps'; packageId: string }
  | { type: 'command-args'; commandIndex: number }
  | null;

export interface IssueFilters {
  scope: 'all' | 'global' | string; // string = configId
  severity: 'all' | 'critical' | 'error' | 'warning' | 'info';
  category: 'all' | string;
}

interface UIState {
  // Codebase drill-down
  codebaseLevel: CodebaseLevel;
  navigateCodebase: (level: CodebaseLevel) => void;

  // Modals
  activeModal: ActiveModal;
  openModal: (modal: ActiveModal) => void;
  closeModal: () => void;

  // Issues filters
  issueFilters: IssueFilters;
  setIssueFilters: (filters: Partial<IssueFilters>) => void;
  // Launch tree selection
  selectedActionId: string | null;
  selectAction: (id: string | null) => void;
}

export const useUIStore = create<UIState>((set) => ({
  codebaseLevel: { type: 'workspace' },
  navigateCodebase: (level) => set({ codebaseLevel: level }),

  activeModal: null,
  openModal: (modal) => set({ activeModal: modal }),
  closeModal: () => set({ activeModal: null }),

  issueFilters: {
    scope: 'all',
    severity: 'all',
    category: 'all',
  },

  setIssueFilters: (filters) => {
    set((state) => ({
      issueFilters: {
        ...state.issueFilters,
        ...filters,
      },
    }));
  },
  selectedActionId: null,
  selectAction: (id) => set({ selectedActionId: id }),
}));
