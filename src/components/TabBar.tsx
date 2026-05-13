type TabName = 'launch' | 'issues'

type Props = {
  activeTab: TabName
  launchCount: number
  issueCount: number
  hasCriticalIssue: boolean
  onTabChange: (tab: TabName) => void
}

export default function TabBar({
  activeTab,
  launchCount,
  issueCount,
  hasCriticalIssue,
  onTabChange
}: Props) {
  return (
    <div className="tabs">
      <div
        className={`tab${activeTab === 'launch' ? ' active' : ''}`}
        id="tab-launch"
        onClick={() => onTabChange('launch')}
      >
        Launch tree <span className="tab-count">{launchCount}</span>
      </div>
      <div
        className={`tab${activeTab === 'issues' ? ' active' : ''}`}
        id="tab-issues"
        onClick={() => onTabChange('issues')}
      >
        Issues <span className={`tab-count${hasCriticalIssue ? ' has-critical' : ''}`}>{issueCount}</span>
      </div>
    </div>
  )
}
