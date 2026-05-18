import { useState } from 'react'
import type { LaunchDescription, LaunchAction } from '../../types/layer2'
import LaunchActionNode from './LaunchActionNode'

export type LaunchTreeProps = {
  launchDescriptions: LaunchDescription[]
  selectedActionId: string | null
  onSelectAction: (id: string) => void
}

const collectExpandableIds = (descriptions: LaunchDescription[]) => {
  const ids: string[] = []
  descriptions.forEach(desc => {
    Object.values(desc.actions).forEach(action => {
      if ((action.action_type === 'group' || action.action_type === 'push_namespace') && action.children?.length) {
        ids.push(action.id)
      }
    })
  })
  return ids
}

const collectChildActionIds = (desc: LaunchDescription) => {
  const childIds = new Set<string>()
  Object.values(desc.actions).forEach(action => {
    if ((action.action_type === 'group' || action.action_type === 'push_namespace') && action.children?.length) {
      action.children.forEach(childId => childIds.add(childId))
    }
  })
  return childIds
}

export default function LaunchTree({ launchDescriptions, selectedActionId, onSelectAction }: LaunchTreeProps) {
  const [openIds, setOpenIds] = useState(() => new Set<string>(collectExpandableIds(launchDescriptions)))

  const toggleAction = (id: string) => {
    setOpenIds(prev => {
      const next = new Set(prev)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })
  }

  const isActionOpen = (id: string) => openIds.has(id)

  const renderNode = (action: LaunchAction, depth: number, actions: Record<string, LaunchAction>) => {
    return (
      <LaunchActionNode
        key={action.id}
        action={action}
        actions={actions}
        depth={depth}
        selectedActionId={selectedActionId}
        isOpen={isActionOpen(action.id)}
        onSelect={onSelectAction}
        onToggle={toggleAction}
        isActionOpen={isActionOpen}
      />
    )
  }

  return (
    <>
      {launchDescriptions.map(desc => {
        const childIds = collectChildActionIds(desc)

        return (
          <div key={desc.id}>
            <div className="launch-section-header">
              <span className="launch-file-name">{desc.launch_file_id}</span>
              <span className="launch-format-badge">{desc.format}</span>
            </div>
            <div className="launch-section-line" />
            {desc.launch_sequence.map(actionId => {
              const action = desc.actions[actionId]
              if (!action || childIds.has(actionId)) return null
              return renderNode(action, 0, desc.actions)
            })}
            <div style={{ height: 18 }} />
          </div>
        )
      })}
    </>
  )
}
