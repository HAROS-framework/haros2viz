/**
 * Layer 2: Launch Descriptions and Actions
 */

import type { ElementProvenance, IRExpression } from './common';

// Discriminated union for LaunchSubstitution
export type LaunchSubstitution =
  | { type: 'literal'; value: unknown }
  | { type: 'argument_reference'; argument_name: string; default_value?: unknown }
  | { type: 'environment_variable'; variable_name: string; default_value?: unknown }
  | { type: 'file_path'; package: string; relative_path: string }
  | { type: 'expression'; expression: IRExpression };

export interface Remapping {
  from: string;
  to: LaunchSubstitution;
}

// Base fields shared by all action types
interface LaunchActionBase {
  id: string;
  conditions: IRExpression[];
  provenance: ElementProvenance;
}

export interface DeclareArgumentAction extends LaunchActionBase {
  action_type: 'declare_argument';
  name: string;
  default_value?: LaunchSubstitution;
  description?: string;
  choices?: unknown[];
}

export interface NodeAction extends LaunchActionBase {
  action_type: 'node';
  package: LaunchSubstitution;
  executable: LaunchSubstitution;
  name?: LaunchSubstitution;
  namespace?: LaunchSubstitution;
  parameters?: Record<string, LaunchSubstitution>;
  remappings?: Remapping[];
  ros_arguments?: string[];
}

export interface IncludeAction extends LaunchActionBase {
  action_type: 'include';
  included_launch_id: string;
  argument_mappings?: Record<string, LaunchSubstitution>;
}

export interface GroupAction extends LaunchActionBase {
  action_type: 'group';
  children: string[];
  namespace?: LaunchSubstitution;
  set_parameters?: Record<string, LaunchSubstitution>;
}

export interface PushNamespaceAction extends LaunchActionBase {
  action_type: 'push_namespace';
  namespace: LaunchSubstitution;
  children: string[];
}

export interface SetParameterAction extends LaunchActionBase {
  action_type: 'set_parameter';
  name: string;
  value: LaunchSubstitution;
  target_scope?: 'local' | 'global';
}

// The discriminated union — TypeScript can narrow this by action_type
export type LaunchAction =
  | DeclareArgumentAction
  | NodeAction
  | IncludeAction
  | GroupAction
  | PushNamespaceAction
  | SetParameterAction;

export interface LaunchDescription {
  id: string;
  launch_file_id: string;
  format: 'python' | 'xml' | 'yaml';
  actions: Record<string, LaunchAction>;
  launch_sequence: string[];
  provenance: ElementProvenance;
}
