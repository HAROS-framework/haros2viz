import type { ReactNode } from 'react'
import type { LaunchAction, LaunchSubstitution } from '../types/layer2'
import type { IRExpression } from '../types/common'

export function renderIR(expr: IRExpression): string {
  if (!Array.isArray(expr)) {
    if (expr === null) return 'null'
    if (typeof expr === 'string') return JSON.stringify(expr)
    if (typeof expr === 'number' || typeof expr === 'boolean') return String(expr)
    return '«unknown»'
  }

  const op = expr[0]
  if (op === 'eq') return `${renderIR(expr[1] as IRExpression)} == ${renderIR(expr[2] as IRExpression)}`
  if (op === 'neq') return `${renderIR(expr[1] as IRExpression)} != ${renderIR(expr[2] as IRExpression)}`
  if (op === 'and') return expr.slice(1).map(renderIR).join(' && ')
  if (op === 'or') return '(' + expr.slice(1).map(renderIR).join(' || ') + ')'
  if (op === 'not') return '!' + renderIR(expr[1])
  if (op === 'launch_arg_get') return 'arg(' + expr[1] + ')'
  if (op === 'param_get') return 'param(' + expr[1] + ')'
  if (op === 'feature_selected') return 'feature(' + expr[1] + ')'
  if (op === 'lifecycle_state_active') return 'lifecycle == active'
  return '«unknown»'
}

export function renderSubst(value: LaunchSubstitution | undefined | null, asText = false): ReactNode {
  if (value === undefined || value === null) return ''
  if (typeof value !== 'object') return String(value)

  if (value.type === 'literal') {
    return String(value.value)
  }

  if (value.type === 'argument_reference') {
    const text = `{${value.argument_name}}`
    return asText ? text : <span className="subst">{`{${value.argument_name}}`}</span>
  }

  if (value.type === 'environment_variable') {
    const text = `$${value.variable_name}`
    return asText ? text : <span className="subst">{text}</span>
  }

  if (value.type === 'file_path') {
    return `${value.package}/${value.relative_path}`
  }

  if (value.type === 'expression') {
    return renderIR(value.expression)
  }

  return JSON.stringify(value)
}

export function substIsLiteral(value: LaunchSubstitution | undefined | null): value is { type: 'literal'; value: string | number | boolean } {
  return !!value && typeof value === 'object' && value.type === 'literal'
}

export function typeInfo(action: LaunchAction) {
  const map: Record<string, { abbr: string; cls: string; label: string }> = {
    node: { abbr: 'N', cls: 'chip-node', label: 'node' },
    include: { abbr: 'INC', cls: 'chip-include', label: 'include' },
    group: { abbr: 'GRP', cls: 'chip-group', label: 'group' },
    push_namespace: { abbr: 'NS', cls: 'chip-ns', label: 'push_namespace' },
    declare_argument: { abbr: 'ARG', cls: 'chip-arg', label: 'declare_argument' },
    set_parameter: { abbr: 'SET', cls: 'chip-param', label: 'set_parameter' }
  }

  return map[action.action_type] || { abbr: '?', cls: 'chip-arg', label: action.action_type }
}

export function treeLabel(action: LaunchAction): ReactNode {
  if (action.action_type === 'node') {
    const pkg = renderSubst((action as any).package, true)
    const exec = renderSubst((action as any).executable, true)
    const name = (action as any).name ? <span className="dim"> as {renderSubst((action as any).name, true)}</span> : null
    return <>{pkg}/{exec}{name}</>
  }

  if (action.action_type === 'include') {
    return <><span className="dim">→</span> {(action as any).included_launch_id}</>
  }

  if (action.action_type === 'group') {
    const ns = (action as any).namespace ? <span className="dim"> ns:{renderSubst((action as any).namespace, true)}</span> : null
    return <>group{ns}</>
  }

  if (action.action_type === 'push_namespace') {
    return renderSubst((action as any).namespace, true)
  }

  if (action.action_type === 'declare_argument') {
    const def = (action as any).default_value !== undefined ? <span className="dim"> = {renderSubst((action as any).default_value, true)}</span> : null
    return <>{(action as any).name}{def}</>
  }

  if (action.action_type === 'set_parameter') {
    return <>{(action as any).name} = {renderSubst((action as any).value, true)}</>
  }

  return (action as any).id
}

export function condBadge(conds?: IRExpression[]): ReactNode {
  if (!conds || !conds.length) return null

  const title = conds.map(renderIR).join(' && ')
  const text = renderIR(conds[0]) + (conds.length > 1 ? ' …' : '')
  return (
    <span className="cond-badge" title={title}>
      if {text}
    </span>
  )
}

export function confDot(confidence?: number): ReactNode {
  const c = confidence ?? 1.0
  const cls = c >= 0.85 ? 'conf-high' : c >= 0.6 ? 'conf-med' : 'conf-low'
  const pct = Math.round(c * 100)
  return <span className={`conf-pip ${cls}`} title={`confidence: ${pct}%`} />
}
