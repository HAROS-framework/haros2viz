import type { ReactNode } from 'react'
import type { LaunchAction } from '../../types/layer2'
import { confDot, renderIR, renderSubst, substIsLiteral, typeInfo } from '../../utils/renderers'

const TYPE_COLORS: Record<string, string> = {
  node: 'var(--node-fg)',
  include: 'var(--include-fg)',
  group: 'var(--group-fg)',
  push_namespace: 'var(--ns-fg)',
  declare_argument: 'var(--arg-fg)',
  set_parameter: 'var(--param-fg)'
}

const field = (key: string, val: ReactNode) => (
  <div className="detail-field">
    <div className="detail-key">{key}</div>
    <div className="detail-val">{val}</div>
  </div>
)

const substField = (key: string, value: any) => {
  const isLit = substIsLiteral(value)
  const rendered = renderSubst(value)
  const cls = isLit ? '' : ' subst-val'
  return (
    <div className="detail-field">
      <div className="detail-key">{key}</div>
      <div className={`detail-val${cls}`}>{rendered}</div>
    </div>
  )
}

type Props = {
  action: LaunchAction | null
  onClose: () => void
}

export default function ActionDetail({ action, onClose }: Props) {
  if (!action) {
    return (
      <div className="detail-empty">
        <div className="detail-empty-inner">
          <div className="detail-empty-icon">▸</div>
          Select any action<br />to inspect its details
        </div>
      </div>
    )
  }

  const ti = typeInfo(action)
  let propsSection: ReactNode = null

  if (action.action_type === 'node') {
    propsSection = (
      <>
        {substField('package', (action as any).package)}
        {substField('executable', (action as any).executable)}
        {(action as any).name && substField('name', (action as any).name)}
        {(action as any).namespace && substField('namespace', (action as any).namespace)}
        {(action as any).parameters && Object.keys((action as any).parameters).length > 0 && (
          field(
            'parameters',
            <span style={{ lineHeight: 1.8 }}>
              {Object.entries((action as any).parameters as Record<string, unknown>).map(([k, v]) => (
                <span key={k}>
                  {k}: {renderSubst(v as any)}<br />
                </span>
              ))}
            </span>
          )
        )}
        {(action as any).remappings && (action as any).remappings.length > 0 && (
          field(
            'remappings',
            <span style={{ lineHeight: 1.8 }}>
              {(action as any).remappings.map((r: any) => (
                <span key={`${r.from}-${String(r.to)}`}>
                  {r.from} → {renderSubst(r.to)}<br />
                </span>
              ))}
            </span>
          )
        )}
      </>
    )
  } else if (action.action_type === 'declare_argument') {
    propsSection = (
      <>
        {field('name', (action as any).name)}
        {(action as any).default_value !== undefined && substField('default', (action as any).default_value)}
        {(action as any).choices?.length > 0 && field('choices', (action as any).choices.join(', '))}
        {(action as any).description && (
          <div className="detail-field">
            <div className="detail-key">description</div>
            <div className="detail-val sans" style={{ fontFamily: 'var(--sans)', color: 'var(--text1)' }}>
              {(action as any).description}
            </div>
          </div>
        )}
      </>
    )
  } else if (action.action_type === 'include') {
    propsSection = (
      <>
        {field('target', (action as any).included_launch_id)}
        {(action as any).argument_mappings && Object.keys((action as any).argument_mappings).length > 0 && (
          field(
            'argument mappings',
            <span style={{ lineHeight: 1.8 }}>
              {Object.entries((action as any).argument_mappings as Record<string, unknown>).map(([k, v]) => (
                <span key={k}>
                  {k}: {renderSubst(v as any)}<br />
                </span>
              ))}
            </span>
          )
        )}
      </>
    )
  } else if (action.action_type === 'group') {
    propsSection = (
      <>
        {(action as any).namespace && substField('namespace', (action as any).namespace)}
        {(action as any).set_parameters && Object.keys((action as any).set_parameters).length > 0 && (
          field(
            'set parameters',
            <span style={{ lineHeight: 1.8 }}>
              {Object.entries((action as any).set_parameters as Record<string, unknown>).map(([k, v]) => (
                <span key={k}>
                  {k}: {renderSubst(v as any)}<br />
                </span>
              ))}
            </span>
          )
        )}
      </>
    )
  } else if (action.action_type === 'push_namespace') {
    propsSection = substField('namespace', (action as any).namespace)
  } else if (action.action_type === 'set_parameter') {
    propsSection = (
      <>
        {field('name', (action as any).name)}
        {substField('value', (action as any).value)}
        {(action as any).target_scope && field('scope', (action as any).target_scope)}
      </>
    )
  }

  const conditionNodes = action.conditions?.map((cond, idx) => (
    <div className="ir-expr" key={idx}>
      {renderIR(cond)}
    </div>
  ))

  const provenance = action.provenance

  return (
    <>
      <div className="detail-header">
        <div style={{ flex: 1, minWidth: 0 }}>
          <div
            className="detail-type-badge"
            style={{ display: 'inline-flex', color: TYPE_COLORS[action.action_type] || 'inherit' }}
          >
            {ti.label}
          </div>
          <div className="detail-id">{action.id}</div>
        </div>
        <span className="detail-close" onClick={onClose}>
          ✕
        </span>
      </div>
      {propsSection ? (
        <div className="detail-section">
          <div className="detail-section-title">Properties</div>
          {propsSection}
        </div>
      ) : null}
      {conditionNodes?.length ? (
        <div className="detail-section">
          <div className="detail-section-title">Conditions</div>
          {conditionNodes}
        </div>
      ) : null}
      {provenance ? (
        <div className="detail-section">
          <div className="detail-section-title">Provenance</div>
          {field('method', provenance.extraction_method)}
          {field('confidence', <>{confDot(provenance.confidence)} {Math.round(provenance.confidence * 100)}%</>)}
          {provenance.source_location ? field('location', `${provenance.source_location.file_path}:${provenance.source_location.line_start}`) : null}
        </div>
      ) : null}
    </>
  )
}
