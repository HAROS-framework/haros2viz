/**
 * Common types used across all metamodel layers
 */

export interface SourceRef {
  file_path: string;
  line_start: number;
  line_end?: number;
  column_start?: number;
  column_end?: number;
  note?: string;
}

export type ExtractionMethod =
  | 'static_analysis'
  | 'runtime_discovery'
  | 'annotation'
  | 'composition'
  | 'heuristic';

export interface ElementProvenance {
  extraction_method: ExtractionMethod;
  confidence: number; // 0.0–1.0
  source_location?: SourceRef;
  additional_locations?: SourceRef[];
  extractor_version?: string;
  extraction_timestamp?: string;
  extraction_context?: Record<string, unknown>;
  notes?: string;
}

export interface QoSProfile {
  history: 'keep_last' | 'keep_all';
  depth?: number;
  reliability: 'reliable' | 'best_effort';
  durability: 'transient_local' | 'volatile';
  deadline?: Duration;
  lifespan?: Duration;
  liveliness?: 'automatic' | 'manual_by_topic' | 'manual_by_node';
  liveliness_lease_duration?: Duration;
}

// Exactly one of seconds or nanoseconds must be set
export type Duration =
  | { seconds: number; nanoseconds?: never }
  | { nanoseconds: number; seconds?: never };

export interface ElementRef {
  type: string;
  id: string;
  role?: string;
}

// IR expressions are nested arrays of primitives
// e.g. ["eq", ["launch_arg_get", "use_camera"], "true"]
export type IRExpression = string | number | boolean | IRExpression[];
