import { useMemo, useState } from 'react'
import './App.css'
import { MODEL } from './data/model'
import type { LaunchAction, IssueSeverity } from './types'
import TopBar from './components/TopBar'
import TabBar from './components/TabBar'
import LaunchTree from './components/LaunchTree/LaunchTree'
import ActionDetail from './components/LaunchTree/ActionDetail'
import IssuesPanel from './components/Issues/IssuesPanel'

function App() {
  const [activeTab, setActiveTab] = useState<'launch' | 'issues'>('launch')
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [issueFilter, setIssueFilter] = useState<IssueSeverity | 'all'>('all')

  const launchCount = useMemo(() => {
    let count = 0
    MODEL.launch_descriptions.forEach(desc => {
      desc.launch_sequence.forEach(actionId => {
        const action = desc.actions[actionId]
        if (action && !action._skip_top_level) count += 1
      })
    })
    return count
  }, [])

  const hasCriticalIssue = useMemo(
    () => MODEL.issues.some(issue => issue.severity === 'critical'),
    []
  )

  const selectedAction = useMemo<LaunchAction | null>(() => {
    if (!selectedId) return null

    for (const desc of MODEL.launch_descriptions) {
      const action = desc.actions[selectedId]
      if (action && !action._skip_top_level) return action

      for (const node of Object.values(desc.actions)) {
        if (node._children && node._children[selectedId]) {
          return node._children[selectedId]
        }
      }
    }

    return null
  }, [selectedId])

  return (
    <div className="app">
      <TopBar meta={MODEL.meta} />
      <TabBar
        activeTab={activeTab}
        launchCount={launchCount}
        issueCount={MODEL.issues.length}
        hasCriticalIssue={hasCriticalIssue}
        onTabChange={setActiveTab}
      />

      <div className={`panel ${activeTab === 'launch' ? 'active' : ''}`} id="panel-launch">
        <div className="launch-layout">
          <div className="tree-pane">
            <LaunchTree
              launchDescriptions={MODEL.launch_descriptions}
              selectedActionId={selectedId}
              onSelectAction={setSelectedId}
            />
          </div>
          <div className="detail-pane">
            <ActionDetail action={selectedAction} onClose={() => setSelectedId(null)} />
          </div>
        </div>
      </div>

      <div className={`panel ${activeTab === 'issues' ? 'active' : ''}`} id="panel-issues">
        <IssuesPanel issues={MODEL.issues} filter={issueFilter} onFilterChange={setIssueFilter} />
      </div>
    </div>
  )
}

export default App
