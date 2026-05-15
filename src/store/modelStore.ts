/**
 * Zustand store for the loaded model
 * Treated as immutable after loading
 */

import { create } from 'zustand';
import type { Model } from '../types/model';

interface ModelState {
  model: Model | null;
  loadModel: (raw: unknown) => void;
  clearModel: () => void;
}

/**
 * Validates that a raw object matches the Model structure
 * Throws a descriptive error if validation fails
 */
function validateModel(raw: unknown): Model {
  if (!raw || typeof raw !== 'object') {
    throw new Error('Model must be a valid JSON object');
  }

  const obj = raw as Record<string, unknown>;

  if (!obj.metamodel_version || typeof obj.metamodel_version !== 'string') {
    throw new Error('Missing or invalid metamodel_version');
  }

  if (!obj.project_name || typeof obj.project_name !== 'string') {
    throw new Error('Missing or invalid project_name');
  }

  if (!obj.extraction_timestamp || typeof obj.extraction_timestamp !== 'string') {
    throw new Error('Missing or invalid extraction_timestamp');
  }

  const requiredKeys = [
    'workspaces',
    'node_implementations',
    'launch_descriptions',
    'execution_configurations',
    'runtime',
    'issues',
    'metrics',
    'verification_results',
  ];

  for (const key of requiredKeys) {
    if (!(key in obj)) {
      throw new Error(`Missing required top-level key: ${key}`);
    }
  }

  if (!Array.isArray(obj.workspaces)) {
    throw new Error('workspaces must be an array');
  }

  if (!Array.isArray(obj.node_implementations)) {
    throw new Error('node_implementations must be an array');
  }

  if (!Array.isArray(obj.launch_descriptions)) {
    throw new Error('launch_descriptions must be an array');
  }

  if (!Array.isArray(obj.execution_configurations)) {
    throw new Error('execution_configurations must be an array');
  }

  if (!obj.runtime || typeof obj.runtime !== 'object') {
    throw new Error('Missing or invalid runtime object');
  }

  return raw as Model;
}

export const useModelStore = create<ModelState>((set) => ({
  model: null,

  loadModel: (raw) => {
    try {
      const model = validateModel(raw);
      set({ model });
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Unknown error';
      throw new Error(`Failed to load model: ${message}`);
    }
  },

  clearModel: () => set({ model: null }),
}));
