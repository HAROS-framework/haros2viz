import type { GroupAction, LaunchAction, PushNamespaceAction } from '../../types/layer2'
import { confDot, condBadge, treeLabel, typeInfo } from '../../utils/renderers'

type ExpandableAction = GroupAction | PushNamespaceAction

type Props = {
  action: LaunchAction
  actions: Record<string, LaunchAction>
  depth: number
  selectedActionId: string | null
  isOpen: boolean
  onSelect: (id: string) => void
  onToggle: (id: string) => void
  isActionOpen: (id: string) => boolean
}

const hasChildren = (action: LaunchAction): action is ExpandableAction => {
  return (
    (action.action_type === 'group' || action.action_type === 'push_namespace') &&
    !!action.children?.length
  )
}

export default function LaunchActionNode({
  action,
  actions,
  depth,
  selectedActionId,
  isOpen,
  onSelect,
  onToggle,
  isActionOpen
}: Props) {
  const ti = typeInfo(action)
  const isExpandable = hasChildren(action)
  const indentPx = depth * 20 + 8
  const selected = selectedActionId === action.id

  return (
    <div className="tree-node" id={`tn-${action.id}`}>
      <div
        className={`tree-row${selected ? ' selected' : ''}`}
        onClick={() => onSelect(action.id)}
      >
        <span className="tree-indent" style={{ width: `${indentPx}px` }} />
        <span
          className={`tree-toggle${isExpandable ? (isOpen ? ' open' : '') : ' leaf'}`}
          onClick={e => {
            if (!isExpandable) return
            e.stopPropagation()
            onToggle(action.id)
          }}
        >
          {isExpandable ? '▸' : ''}
        </span>
        <span className={`action-chip ${ti.cls}`}>{ti.abbr}</span>
        <span className="tree-label">{treeLabel(action)}</span>
        {condBadge(action.conditions)}
        {confDot(action.provenance?.confidence)}
      </div>
      {isExpandable && isOpen && (
        <div id={`ch-${action.id}`}>
          {action.children.map(childId => {
            const child = actions[childId]
            return child ? (
              <LaunchActionNode
                key={child.id}
                action={child}
                actions={actions}
                depth={depth + 1}
                selectedActionId={selectedActionId}
                isOpen={isActionOpen(child.id)}
                onSelect={onSelect}
                onToggle={onToggle}
                isActionOpen={isActionOpen}
              />
            ) : null
          })}
        </div>
      )}
    </div>
  )
}
