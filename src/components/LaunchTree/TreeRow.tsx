import React from 'react'
import type { LaunchAction } from '../../types/layer2'
import ActionChip from './ActionChip'
import ConditionBadge from './ConditionBadge'
import TreeToggle from './TreeToggle'
import { treeLabel, confDot } from '../../utils/renderers'
import styles from './TreeRow.module.css'

interface Props {
  action: LaunchAction
  depth: number
  isOpen: boolean
  isSelected?: boolean
  onToggle: () => void
  onSelect: (id: string) => void
}

export default function TreeRow({ action, depth, isOpen, isSelected = false, onToggle, onSelect }: Props) {
  const hasChildren = Array.isArray((action as any).children) && (action as any).children.length > 0
  const indent = { paddingLeft: `${depth * 16 + 8}px` }

  const handleKeyDown = (event: React.KeyboardEvent<HTMLDivElement>) => {
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault()
      onSelect(action.id)
    }
    if (event.key === 'ArrowRight' && hasChildren && !isOpen) {
      onToggle()
    }
    if (event.key === 'ArrowLeft' && hasChildren && isOpen) {
      onToggle()
    }
  }

  return (
    <div
      className={styles.row}
      style={indent}
      onClick={() => onSelect(action.id)}
      onKeyDown={handleKeyDown}
      role="treeitem"
      tabIndex={0}
      aria-selected={isSelected}
      aria-expanded={hasChildren ? isOpen : undefined}
    >
      <div className={styles.indent}>
        <TreeToggle isOpen={isOpen} onToggle={onToggle} hasChildren={hasChildren} />
      </div>
      <ActionChip action={action} />
      <div className={styles.label}>{treeLabel(action) as any}</div>
      <ConditionBadge conds={(action as any).conditions} />
      <div className={styles.conf}>{confDot((action as any).provenance?.confidence)}</div>
    </div>
  )
}
