import { useState } from 'react'
import type { LaunchDescription, LaunchAction } from '../../types'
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
      if ((action.action_type === 'group' || action.action_type === 'push_namespace') && action.children?.length && action._children) {
        ids.push(action.id)
      }
    })
  })
  return ids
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

  const renderNode = (action: LaunchAction, depth: number) => {
    return (
      <LaunchActionNode
        key={action.id}
        action={action}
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
      {launchDescriptions.map(desc => (
        <div key={desc.id}>
          <div className="launch-section-header">
            <span className="launch-file-name">{desc.launch_file_id}</span>
            <span className="launch-format-badge">{desc.format}</span>
          </div>
          <div className="launch-section-line" />
          {desc.launch_sequence.map(actionId => {
            const action = desc.actions[actionId]
            if (!action || action._skip_top_level) return null
            return renderNode(action, 0)
          })}
          <div style={{ height: 18 }} />
        </div>
      ))}
    </>
  )
}
