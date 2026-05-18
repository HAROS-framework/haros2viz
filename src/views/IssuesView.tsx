import { useMemo, useState } from 'react';
import { useModel } from '../hooks/useModel';
import { useUIStore } from '../store/uiStore';
import IssuesTable from '../components/Issues/IssuesTable';
import type { IssueSeverity } from '../types/layer6';

export function IssuesView() {
  const model = useModel();
  const { issueFilters, setIssueFilters } = useUIStore();
  const [expandedIssueIds, setExpandedIssueIds] = useState<Set<string>>(new Set());

  const allIssues = model?.issues ?? [];

  const scopeOptions = useMemo(() => {
    const scopes = new Set<string>(['all', 'global']);
    allIssues.forEach((issue) => {
      if (issue.execution_configuration_id) {
        scopes.add(issue.execution_configuration_id);
      }
    });
    return Array.from(scopes);
  }, [allIssues]);

  const categoryOptions = useMemo(() => {
    const categories = new Set<string>(['all']);
    allIssues.forEach((issue) => categories.add(issue.category));
    return Array.from(categories).sort();
  }, [allIssues]);

  const filteredIssues = useMemo(() => {
    return allIssues.filter((issue) => {
      if (issueFilters.scope === 'global') {
        if (issue.execution_configuration_id !== null) return false;
      } else if (issueFilters.scope !== 'all') {
        if (issue.execution_configuration_id !== issueFilters.scope) return false;
      }

      if (issueFilters.severity !== 'all' && issue.severity !== issueFilters.severity) {
        return false;
      }

      if (issueFilters.category !== 'all' && issue.category !== issueFilters.category) {
        return false;
      }

      return true;
    });
  }, [allIssues, issueFilters]);

  const severitySummary = useMemo(
    () =>
      allIssues.reduce(
        (acc, issue) => {
          const severity = issue.severity as IssueSeverity;
          acc[severity] = (acc[severity] || 0) + 1;
          return acc;
        },
        { critical: 0, error: 0, warning: 0, info: 0, style: 0 } as Record<IssueSeverity, number>
      ),
    [allIssues]
  );

  const totalCount = allIssues.length;
  const visibleCount = filteredIssues.length;

  const handleFilterChange = (field: 'scope' | 'severity' | 'category', value: string) => {
    setIssueFilters({ [field]: value } as Partial<typeof issueFilters>);
  };

  const toggleIssue = (issueId: string) => {
    setExpandedIssueIds((prev) => {
      const next = new Set(prev);
      if (next.has(issueId)) {
        next.delete(issueId);
      } else {
        next.add(issueId);
      }
      return next;
    });
  };

  if (!model) {
    return (
      <div className="issues-layout">
        <div className="issues-empty-state">Load a HAROS2 JSON model to review issues.</div>
      </div>
    );
  }

  return (
    <div className="issues-layout">
      <div className="issues-filter-bar">
        <div className="issues-filter">
          <label htmlFor="scope-filter">Scope</label>
          <select
            id="scope-filter"
            value={issueFilters.scope}
            onChange={(event) => handleFilterChange('scope', event.target.value)}
          >
            {scopeOptions.map((scope) => (
              <option key={scope} value={scope}>
                {scope === 'all' ? 'All scopes' : scope === 'global' ? 'Global' : scope}
              </option>
            ))}
          </select>
        </div>

        <div className="issues-filter">
          <label htmlFor="severity-filter">Severity</label>
          <select
            id="severity-filter"
            value={issueFilters.severity}
            onChange={(event) => handleFilterChange('severity', event.target.value)}
          >
            <option value="all">All severities</option>
            <option value="critical">Critical</option>
            <option value="error">Error</option>
            <option value="warning">Warning</option>
            <option value="info">Info</option>
          </select>
        </div>

        <div className="issues-filter">
          <label htmlFor="category-filter">Category</label>
          <select
            id="category-filter"
            value={issueFilters.category}
            onChange={(event) => handleFilterChange('category', event.target.value)}
          >
            {categoryOptions.map((category) => (
              <option key={category} value={category}>
                {category === 'all' ? 'All categories' : category}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="issues-summary-bar" id="issues-summary">
        <span className="sum-stat">
          <strong>{totalCount}</strong> total
        </span>
        <span className="sum-stat">
          <strong>{visibleCount}</strong> visible
        </span>
        {(['critical', 'error', 'warning', 'info'] as const).map((level) =>
          severitySummary[level] > 0 ? (
            <span key={level} className="sum-stat">
              <strong>{severitySummary[level]}</strong> {level}
            </span>
          ) : null
        )}
      </div>

      {visibleCount === 0 ? (
        <div className="issues-empty-state">No issues match the selected filters.</div>
      ) : (
        <IssuesTable
          issues={filteredIssues}
          expandedIssueIds={expandedIssueIds}
          onToggleExpand={toggleIssue}
        />
      )}
    </div>
  );
}
