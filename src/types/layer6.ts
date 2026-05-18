/**
 * Layer 6: Verification Results (Issues, Metrics, Verification Results)
 */

import type { ElementProvenance, ElementRef, SourceRef } from './common';

export type IssueSeverity = 'critical' | 'error' | 'warning' | 'info' | 'style';

export type IssueCategory =
  | 'communication'
  | 'timing'
  | 'architecture'
  | 'code_quality'
  | 'standards_compliance'
  | 'resource_usage'
  | 'security';

export interface Issue {
  id: string;
  severity: IssueSeverity;
  category: IssueCategory;
  description: string;
  affected_entities: ElementRef[];
  location?: SourceRef;
  analysis_tool: string;
  analysis_timestamp: string;
  execution_configuration_id?: string | null; // null = global, otherwise scoped to config
  metadata?: Record<string, unknown>;
}

export type MetricCategory =
  | 'performance'
  | 'complexity'
  | 'quality'
  | 'resource_usage'
  | 'architecture'
  | 'reliability';

export type MetricScopeType = 'global' | 'node' | 'topic' | 'package' | 'entity';

export interface MetricScope {
  type: MetricScopeType;
  entity_ref?: ElementRef;
}

export interface Metric {
  id: string;
  name: string;
  category: MetricCategory;
  value: number;
  unit?: string;
  scope: MetricScope;
  analysis_tool: string;
  analysis_timestamp: string;
  execution_configuration_id?: string;
  metadata?: Record<string, unknown>;
  provenance?: ElementProvenance;
}

export type VerificationResultOutcome =
  | 'satisfied'
  | 'violated'
  | 'unknown'
  | 'not_applicable';

export interface VerificationResult {
  id: string;
  property_name: string;
  property_specification: string;
  result: VerificationResultOutcome;
  evidence?: string;
  affected_entities?: ElementRef[];
  analysis_tool: string;
  analysis_timestamp: string;
  execution_configuration_id?: string;
  metadata?: Record<string, unknown>;
}
