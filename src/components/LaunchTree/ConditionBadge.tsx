import { renderIR } from '../../utils/renderers'
import styles from './ConditionBadge.module.css'

interface Props { conds?: any[] }

export default function ConditionBadge({ conds }: Props) {
  if (!conds || !conds.length) return null
  const title = conds.map(renderIR).join(' && ')
  const text = renderIR(conds[0]) + (conds.length > 1 ? ' …' : '')
  return (
    <span className={styles.cond} title={title}>
      if {text}
    </span>
  )
}
