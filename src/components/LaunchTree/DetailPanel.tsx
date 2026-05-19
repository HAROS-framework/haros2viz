import type { ReactNode } from 'react'
import type { LaunchAction } from '../../types/layer2'
import { renderSubst, renderIR } from '../../utils/renderers'
import styles from './DetailPanel.module.css'

// Shown when a substitution is present but cannot be statically resolved
function Unresolved() {
  return <span className={styles.unresolved}>&lt;unresolved&gt;</span>
}

// Renders a substitution for the detail panel; shows <unresolved> if null/undefined
function SubstValue({ value }: { value: Parameters<typeof renderSubst>[0] }) {
  if (value === null || value === undefined) return <Unresolved />
  // env vars can't be resolved client-side — flag them visually
  if (typeof value === 'object' && value.type === 'environment_variable') {
    return (
      <span className={styles.substEnv} title="environment variable — resolved at runtime">
        ${value.variable_name}
        {value.default_value !== undefined && (
          <span className={styles.substDefault}> (default: {String(value.default_value)})</span>
        )}
      </span>
    )
  }
  const rendered = renderSubst(value, false)
  return <>{rendered}</>
}

function renderProperties(action: LaunchAction): ReactNode {
  switch (action.action_type) {
    case 'node':
      return (
        <>
          <Row label="package"    value={<SubstValue value={action.package} />} />
          <Row label="executable" value={<SubstValue value={action.executable} />} />
          {action.name      && <Row label="name"      value={<SubstValue value={action.name} />} />}
          {action.namespace && <Row label="namespace" value={<SubstValue value={action.namespace} />} />}
          {action.remappings && action.remappings.length > 0 && (
            <Row
              label="remappings"
              value={
                <ul className={styles.list}>
                  {action.remappings.map((r, i) => (
                    <li key={i}>{r.from} → <SubstValue value={r.to} /></li>
                  ))}
                </ul>
              }
            />
          )}
        </>
      )

    case 'include':
      return (
        <>
          <Row label="launch file" value={action.included_launch_id} />
          {action.argument_mappings && Object.keys(action.argument_mappings).length > 0 && (
            <Row
              label="arg mappings"
              value={
                <ul className={styles.list}>
                  {Object.entries(action.argument_mappings).map(([k, v]) => (
                    <li key={k}>{k} = <SubstValue value={v} /></li>
                  ))}
                </ul>
              }
            />
          )}
        </>
      )

    case 'group':
      return (
        <>
          {action.namespace && <Row label="namespace" value={<SubstValue value={action.namespace} />} />}
          <Row label="children" value={String(action.children.length)} />
          {action.set_parameters && Object.keys(action.set_parameters).length > 0 && (
            <Row
              label="set_parameters"
              value={
                <ul className={styles.list}>
                  {Object.entries(action.set_parameters).map(([k, v]) => (
                    <li key={k}>{k} = <SubstValue value={v} /></li>
                  ))}
                </ul>
              }
            />
          )}
        </>
      )

    case 'push_namespace':
      return <Row label="namespace" value={<SubstValue value={action.namespace} />} />

    case 'declare_argument':
      return (
        <>
          <Row label="name" value={action.name} />
          {action.default_value !== undefined && (
            <Row label="default" value={<SubstValue value={action.default_value} />} />
          )}
          {action.description && <Row label="description" value={action.description} />}
          {action.choices && action.choices.length > 0 && (
            <Row label="choices" value={action.choices.map(String).join(', ')} />
          )}
        </>
      )

    case 'set_parameter':
      return (
        <>
          <Row label="name"  value={action.name} />
          <Row label="value" value={<SubstValue value={action.value} />} />
          {action.target_scope && <Row label="scope" value={action.target_scope} />}
        </>
      )
  }
}

function Row({ label, value }: { label: string; value: ReactNode }) {
  return (
    <div className={styles.section}>
      <div className={styles.key}>{label}</div>
      <div className={styles.val}>{value}</div>
    </div>
  )
}

interface Props { action: LaunchAction; onClose: () => void }

export default function DetailPanel({ action, onClose }: Props) {
  const prov = action.provenance
  const conds: unknown[] = (action as any).conditions ?? []

  return (
    <div className={styles.panel}>
      <div className={styles.header}>
        <div className={styles.title}>{action.action_type}</div>
        <button aria-label="close" onClick={onClose} className={styles.close}>✕</button>
      </div>

      <Row label="ID" value={<span className={styles.mono}>{action.id}</span>} />

      {renderProperties(action)}

      {conds.length > 0 && (
        <Row
          label="conditions"
          value={
            <ul className={styles.list}>
              {conds.map((c, i) => (
                <li key={i} className={styles.ir}>{renderIR(c as any)}</li>
              ))}
            </ul>
          }
        />
      )}

      {prov && (
        <Row
          label="provenance"
          value={
            <>
              <div>method: {prov.extraction_method}</div>
              <div>confidence: {Math.round((prov.confidence ?? 1.0) * 100)}%</div>
              {prov.source_location && (
                <div>
                  location:{' '}
                  <button
                    className={styles.sourceLink}
                    onClick={() => navigator.clipboard.writeText(
                      `${prov.source_location!.file_path}:${prov.source_location!.line_start}`
                    )}
                    title="click to copy"
                  >
                    {prov.source_location.file_path}:{prov.source_location.line_start}
                  </button>
                </div>
              )}
            </>
          }
        />
      )}
    </div>
  )
}