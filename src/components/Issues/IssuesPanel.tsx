import type { Issue, IssueSeverity } from '../../types/layer6'
import IssueCard from './IssueCard'

type Props = {
  issues: Issue[]
  filter: IssueSeverity | 'all'
  onFilterChange: (filter: IssueSeverity | 'all') => void
}

const filterOptions: Array<{ value: IssueSeverity | 'all'; label: string; color: string }> = [
  { value: 'all', label: 'All', color: '' },
  { value: 'critical', label: 'Critical', color: 'var(--critical)' },
  { value: 'error', label: 'Error', color: 'var(--error)' },
  { value: 'warning', label: 'Warning', color: 'var(--warn)' },
  { value: 'info', label: 'Info', color: 'var(--info)' }
]

const counts = (issues: Issue[]) => {
  return issues.reduce<Record<IssueSeverity, number>>(
    (acc, issue) => {
      acc[issue.severity] = (acc[issue.severity] || 0) + 1
      return acc
    },
    { critical: 0, error: 0, warning: 0, info: 0, style: 0 } as Record<IssueSeverity, number>
  )
}

export default function IssuesPanel({ issues, filter, onFilterChange }: Props) {
  const severityCounts = counts(issues)
  const visibleIssues = filter === 'all' ? issues : issues.filter(issue => issue.severity === filter)

  return (
    <div className="issues-layout">
      <div className="issues-toolbar">
        {filterOptions.map(option => (
          <button
            key={option.value}
            className={`sev-filter-btn${filter === option.value ? ' active' : ''}`}
            id={`f-${option.value}`}
            onClick={() => onFilterChange(option.value)}
          >
            {option.value !== 'all' ? <span className="sev-dot" style={{ background: option.color }} /> : null}
            {option.label}
          </button>
        ))}
      </div>
      <div className="issues-summary-bar" id="issues-summary">
        {(['critical', 'error', 'warning', 'info', 'style'] as IssueSeverity[])
          .filter(sev => severityCounts[sev] > 0)
          .map(sev => (
            <span key={sev} className="sum-stat">
              <strong>{severityCounts[sev]}</strong> {sev}
            </span>
          ))}
      </div>
      <div className="issues-scroll" id="issues-list">
        {visibleIssues.length === 0 ? (
          <div className="empty-state">No issues match the selected filter.</div>
        ) : (
          visibleIssues.map(issue => <IssueCard key={issue.id} issue={issue} />)
        )}
      </div>
    </div>
  )
}
