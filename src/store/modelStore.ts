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

  if (!obj.layers || typeof obj.layers !== 'object') {
    throw new Error('Missing layers object');
  }

  const layers = obj.layers as Record<string, unknown>;

  // Validate required layer keys
  const requiredLayers = ['layer0', 'layer1', 'layer2', 'layer3', 'layer4', 'layer5', 'layer6'];
  for (const layer of requiredLayers) {
    if (!(layer in layers)) {
      throw new Error(`Missing required layer: ${layer}`);
    }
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
