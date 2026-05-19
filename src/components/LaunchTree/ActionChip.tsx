import type { LaunchAction } from '../../types/layer2'
import { typeInfo } from '../../utils/renderers'
import styles from './ActionChip.module.css'

interface Props { action: LaunchAction }

export default function ActionChip({ action }: Props) {
  const info = typeInfo(action as any)
  const chipClass = styles[info.cls as keyof typeof styles] || styles['chip-arg']
  return (
    <span className={`${styles.chip} ${chipClass}`} aria-hidden>
      {info.abbr}
    </span>
  )
}
