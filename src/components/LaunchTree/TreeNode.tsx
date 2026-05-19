import { useState } from 'react'
import type { LaunchAction } from '../../types/layer2'
import TreeRow from './TreeRow'
import styles from './TreeNode.module.css'
import useLaunchTreeSelection from '../../hooks/useLaunchTreeSelection'

interface Props { action: LaunchAction; depth?: number; childrenMap?: Record<string, LaunchAction> }

export default function TreeNode({ action, depth = 0, childrenMap }: Props) {
  const [isOpen, setOpen] = useState(true)
  const { selectedActionId, selectAction } = useLaunchTreeSelection()

  const onToggle = () => setOpen((v) => !v)

  const children = (action as any).children || []

  return (
    <div className={styles.node} id={`tn-${action.id}`}>
      <TreeRow action={action} depth={depth} isOpen={isOpen} isSelected={selectedActionId === action.id} onToggle={onToggle} onSelect={selectAction} />
      {isOpen && children.length > 0 && (
        <div className={styles.children}>
          {children.map((cid: string) => {
            const child = childrenMap?.[cid]
            if (!child) {
              console.debug(`[LaunchTree] missing action reference: ${cid}`)
              return (
                <div key={cid} className={styles.missing}>
                  — missing action —
                </div>
              )
            }
            return <TreeNode key={child.id} action={child} depth={depth + 1} childrenMap={childrenMap} />
          })}
        </div>
      )}
    </div>
  )
}
