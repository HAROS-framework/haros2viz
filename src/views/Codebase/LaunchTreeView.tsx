import { useEffect } from 'react'
import { useModel } from '../../hooks/useModel'
import { useUIStore } from '../../store/uiStore'
import useLaunchTreeSelection from '../../hooks/useLaunchTreeSelection'
import { TreeNode, DetailPanel } from '../../components/LaunchTree'
import LaunchTreeErrorBoundary from './LaunchTreeErrorBoundary'
import styles from './LaunchTreeView.module.css'
import type { LaunchAction } from '../../types/layer2'

function LaunchTreeViewInner({ launchDescId }: { launchDescId?: string }) {
  const model = useModel()
  const codebaseLevel = useUIStore((s) => s.codebaseLevel)
  const { selectedActionId, selectAction } = useLaunchTreeSelection()

  const ldId = launchDescId ?? (codebaseLevel.type === 'launch' ? codebaseLevel.launchDescId : undefined)

  // Clear selection when unmounting (navigating away)
  useEffect(() => {
    return () => { useUIStore.getState().selectAction(null) }
  }, [])

  if (!model)  return <div className={styles.empty}>No model loaded</div>
  if (!ldId)   return <div className={styles.empty}>No launch selected</div>

  const ld = model.launch_descriptions.find((x) => x.id === ldId)
  if (!ld) return <div className={styles.empty}>Launch description not found</div>

  const childrenMap = ld.actions as Record<string, LaunchAction>
  const selectedAction = selectedActionId ? childrenMap[selectedActionId] ?? null : null

  return (
    <div className={styles.layout}>
      <div className={styles.header}>
        <div className={styles.title}>{ld.launch_file_id}</div>
        {/* TODO: Phase 7 Add to config button */}
      </div>
      <div className={styles.content}>
        <div className={styles.treePane} role="tree">
          {ld.launch_sequence?.length ? (
            ld.launch_sequence.map((aid) => {
              const action = childrenMap[aid]
              if (!action) return null
              return (
                <TreeNode key={action.id} action={action} childrenMap={childrenMap} />
              )
            })
          ) : (
            <div className={styles.empty}>No actions in this file</div>
          )}
        </div>

        <div className={styles.detailPane} aria-live="polite">
          {selectedAction ? (
            <DetailPanel action={selectedAction} onClose={() => selectAction(null)} />
          ) : (
            <div className={styles.emptyDetail}>Select an action to inspect it</div>
          )}
        </div>
      </div>
    </div>
  )
}

export default function LaunchTreeView(props: { launchDescId?: string; packageId?: string }) {
  return (
    <LaunchTreeErrorBoundary>
      <LaunchTreeViewInner launchDescId={props.launchDescId} />
    </LaunchTreeErrorBoundary>
  )
}