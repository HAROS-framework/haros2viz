export type IRExpression = any[]

export type SourceLocation = {
  file_path: string
  line_start: number
  line_end?: number
}

export type Provenance = {
  extraction_method: string
  confidence: number
  source_location: SourceLocation
}

export type LiteralSubstitution = {
  type: 'literal'
  value: string | number | boolean
}

export type ArgumentReferenceSubstitution = {
  type: 'argument_reference'
  argument_name: string
}

export type EnvironmentVariableSubstitution = {
  type: 'environment_variable'
  variable_name: string
}

export type FilePathSubstitution = {
  type: 'file_path'
  package: string
  relative_path: string
}

export type ExpressionSubstitution = {
  type: 'expression'
  expression: IRExpression
}

export type Substitution =
  | LiteralSubstitution
  | ArgumentReferenceSubstitution
  | EnvironmentVariableSubstitution
  | FilePathSubstitution
  | ExpressionSubstitution

export type LaunchActionType =
  | 'node'
  | 'include'
  | 'group'
  | 'push_namespace'
  | 'declare_argument'
  | 'set_parameter'

export interface LaunchActionBase {
  id: string
  action_type: LaunchActionType
  conditions?: IRExpression[]
  provenance?: Provenance
  _skip_top_level?: boolean
  children?: string[]
  _children?: Record<string, LaunchAction>
}

export interface DeclareArgumentAction extends LaunchActionBase {
  action_type: 'declare_argument'
  name: string
  default_value?: Substitution
  description?: string
  choices?: string[]
}

export interface NodeAction extends LaunchActionBase {
  action_type: 'node'
  package: Substitution
  executable: Substitution
  name?: Substitution
  namespace?: Substitution
  parameters?: Record<string, Substitution>
  remappings?: Array<{ from: string; to: Substitution }>
}

export interface IncludeAction extends LaunchActionBase {
  action_type: 'include'
  included_launch_id: string
  argument_mappings?: Record<string, Substitution>
}

export interface GroupAction extends LaunchActionBase {
  action_type: 'group'
  namespace?: Substitution
  set_parameters?: Record<string, Substitution>
}

export interface PushNamespaceAction extends LaunchActionBase {
  action_type: 'push_namespace'
  namespace: Substitution
}

export interface SetParameterAction extends LaunchActionBase {
  action_type: 'set_parameter'
  name: string
  value: Substitution
  target_scope?: string
}

export type LaunchAction =
  | DeclareArgumentAction
  | NodeAction
  | IncludeAction
  | GroupAction
  | PushNamespaceAction
  | SetParameterAction
  | LaunchActionBase

export interface LaunchDescription {
  id: string
  launch_file_id: string
  format: string
  launch_sequence: string[]
  actions: Record<string, LaunchAction>
}

export type IssueSeverity = 'critical' | 'error' | 'warning' | 'info'

export type AffectedEntity = {
  type: string
  id: string
}

export type IssueLocation = {
  file_path: string
  line_start: number
}

export type Issue = {
  id: string
  severity: IssueSeverity
  category: string
  description: string
  affected_entities: AffectedEntity[]
  location: IssueLocation | null
  analysis_tool: string
  analysis_timestamp: string
  execution_configuration_id: string | null
  metadata?: Record<string, unknown>
}

export interface ModelMeta {
  project: string
  ros_distro: string
  extracted: string
}

export interface Model {
  meta: ModelMeta
  launch_descriptions: LaunchDescription[]
  issues: Issue[]
}
