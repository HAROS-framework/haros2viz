/**
 * Zustand store for execution configurations
 * Manages active configs, drafts, and user-built configs (persisted to localStorage)
 */

import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { ExecutionConfiguration, ExecutionCommand } from '../types/layer3';
import type { ResolutionOutput } from '../resolver/types';

interface ConfigurationState {
  // Which pre-existing config is currently displayed in the graph
  activeConfigId: string | null;
  // Second config for comparison mode (null = not comparing)
  compareConfigId: string | null;
  setActiveConfig: (id: string | null) => void;
  setCompareConfig: (id: string | null) => void;

  // Configuration currently being interactively built
  draftConfig: ExecutionConfiguration | null;
  startDraft: (name: string) => void;
  addCommandToDraft: (cmd: ExecutionCommand) => void;
  removeCommandFromDraft: (index: number) => void;
  updateDraftCommandArgs: (index: number, args: Record<string, string>) => void;
  saveDraft: () => void; // Moves draft to userConfigs
  discardDraft: () => void;

  // User-built configs (persisted to localStorage)
  userConfigs: ExecutionConfiguration[];

  // Cached resolution results keyed by config ID
  // This will be populated by the resolver in later phases
  resolvedConfigs: Record<string, ResolutionOutput>;
  storeResolution: (configId: string, result: ResolutionOutput) => void;

  // UI state for the Configurations view
  sidebarCollapsed: boolean;
  issuesPanelCollapsed: boolean;
  toggleSidebar: () => void;
  toggleIssuesPanel: () => void;
}

export const useConfigurationStore = create<ConfigurationState>()(
  persist(
    (set) => ({
      activeConfigId: null,
      compareConfigId: null,

      setActiveConfig: (id) => set({ activeConfigId: id }),
      setCompareConfig: (id) => set({ compareConfigId: id }),
      sidebarCollapsed: false,
      issuesPanelCollapsed: false,
      toggleSidebar: () => set((s) => ({ sidebarCollapsed: !s.sidebarCollapsed })),
      toggleIssuesPanel: () => set((s) => ({ issuesPanelCollapsed: !s.issuesPanelCollapsed })),

      draftConfig: null,

      startDraft: (name) => {
        const newDraft: ExecutionConfiguration = {
          id: `draft-${Date.now()}`,
          name,
          execution_commands: [],
        };
        set({ draftConfig: newDraft });
      },

      addCommandToDraft: (cmd) => {
        set((state) => {
          if (!state.draftConfig) return state;
          return {
            draftConfig: {
              ...state.draftConfig,
              execution_commands: [...state.draftConfig.execution_commands, cmd],
            },
          };
        });
      },

      removeCommandFromDraft: (index) => {
        set((state) => {
          if (!state.draftConfig) return state;
          return {
            draftConfig: {
              ...state.draftConfig,
              execution_commands: state.draftConfig.execution_commands.filter(
                (_, i) => i !== index
              ),
            },
          };
        });
      },

      updateDraftCommandArgs: (index, args) => {
        set((state) => {
          if (!state.draftConfig) return state;
          const commands = [...state.draftConfig.execution_commands];
          const cmd = commands[index];
          if (!cmd) return state;

          commands[index] = {
            ...cmd,
            arguments: args,
          };

          return {
            draftConfig: {
              ...state.draftConfig,
              execution_commands: commands,
            },
          };
        });
      },

      saveDraft: () => {
        set((state) => {
          if (!state.draftConfig) return state;
          return {
            userConfigs: [...state.userConfigs, state.draftConfig],
            draftConfig: null,
          };
        });
      },

      discardDraft: () => set({ draftConfig: null }),

      userConfigs: [],
      resolvedConfigs: {},

      storeResolution: (configId, result) => {
        set((state) => ({
          resolvedConfigs: {
            ...state.resolvedConfigs,
            [configId]: result,
          },
        }));
      },
    }),
    {
      name: 'haros2-user-configs',
      partialize: (state) => ({ userConfigs: state.userConfigs }),
    }
  )
);
