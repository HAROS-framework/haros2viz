import type { Issue } from '../../types/layer6'
import type { ElementRef } from '../../types/common'
import SeverityTag from '../SeverityTag'
import EntityChip from '../EntityChip'

function renderEntityChip(entity: ElementRef) {
  return <EntityChip key={entity.id} ref={entity} />
}

type Props = {
  issue: Issue
}

export default function IssueCard({ issue }: Props) {
  const locStr = issue.location ? `${issue.location.file_path}:${issue.location.line_start}` : null

  return (
    <div className={`issue-card sev-${issue.severity}`}>
      <div className="issue-header">
        <SeverityTag severity={issue.severity} />
        <span className="cat-tag">{issue.category}</span>
        {issue.execution_configuration_id ? <span className="config-tag">{issue.execution_configuration_id}</span> : null}
      </div>
      <div className="issue-desc">{issue.description}</div>
      {issue.affected_entities.length ? <div className="entity-row">{issue.affected_entities.map(renderEntityChip)}</div> : null}
      {issue.metadata && Object.keys(issue.metadata).length > 0 ? (
        <div className="issue-metadata">
          {Object.entries(issue.metadata).map(([key, value]) => (
            <div className="metadata-entry" key={key}>
              <span className="metadata-key">{key}</span>
              <span className="metadata-value">{typeof value === 'string' ? value : JSON.stringify(value)}</span>
            </div>
          ))}
        </div>
      ) : null}
      <div className="issue-footer">
        {locStr ? (
          <span className="issue-footer-item">
            <span className="lbl">loc</span>
            {locStr}
          </span>
        ) : null}
        <span className="issue-footer-item">
          <span className="lbl">tool</span>
          {issue.analysis_tool}
        </span>
        <span className="issue-footer-item">
          <span className="lbl">when</span>
          {new Date(issue.analysis_timestamp).toLocaleString()}
        </span>
      </div>
    </div>
  )
}
