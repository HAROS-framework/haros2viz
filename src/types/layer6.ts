/**
 * Layer 6: Verification Results (Issues, Metrics, Verification Results)
 */

import type { ElementProvenance, SourceRef } from './common';

export type IssueSeverity = 'critical' | 'error' | 'warning' | 'info';

export interface AffectedEntity {
  type: string;
  id: string;
}

export interface Issue {
  id: string;
  severity: IssueSeverity;
  category: string;
  description: string;
  affected_entities: AffectedEntity[];
  location?: SourceRef;
  analysis_tool: string;
  analysis_timestamp: string;
  execution_configuration_id?: string | null; // null = global, otherwise scoped to config
  metadata?: Record<string, unknown>;
  provenance: ElementProvenance;
}

export interface Metric {
  id: string;
  name: string;
  value: number;
  unit: string;
  execution_configuration_id?: string;
  timestamp: string;
  provenance: ElementProvenance;
}

export interface VerificationResult {
  id: string;
  test_name: string;
  passed: boolean;
  message?: string;
  execution_configuration_id?: string;
  timestamp: string;
  provenance: ElementProvenance;
}
