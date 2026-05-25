import { useModelStore } from '../../store/modelStore';
import { useConfigurationStore } from '../../store/configurationStore';
import SeverityTag from '../../components/SeverityTag';
import styles from './IssuesSummaryPanel.module.css';

export function IssuesSummaryPanel() {
  const model = useModelStore((s) => s.model);
  const activeId = useConfigurationStore((s) => s.activeConfigId);
  const collapsed = useConfigurationStore((s) => s.issuesPanelCollapsed);
  const toggle = useConfigurationStore((s) => s.toggleIssuesPanel);

  const issues = (model?.issues ?? []).filter(
    (issue) => issue.execution_configuration_id === activeId
  );

  const criticalCount = issues.filter((i) => i.severity === 'critical').length;
  const errorCount = issues.filter((i) => i.severity === 'error').length;
  const warnCount = issues.filter((i) => i.severity === 'warning').length;

  const badgeText =
    issues.length > 0 ? `${issues.length} issue${issues.length !== 1 ? 's' : ''}` : 'No issues';

  return (
    <div className={`${styles.panel} ${collapsed ? styles.collapsed : ''}`}>
      <button className={styles.header} onClick={toggle} aria-expanded={!collapsed}>
        <span className={styles.title}>Issues</span>
        <span className={`${styles.badge} ${criticalCount > 0 ? styles.critical : ''}`}>
          {badgeText}
          {issues.length > 0 && (
            <span className={styles.breakdown}>
              {criticalCount > 0 && ` · ${criticalCount} critical`}
              {errorCount > 0 && ` · ${errorCount} error${errorCount !== 1 ? 's' : ''}`}
              {warnCount > 0 && ` · ${warnCount} warning${warnCount !== 1 ? 's' : ''}`}
            </span>
          )}
        </span>
        <span className={styles.chevron}>{collapsed ? '▲' : '▼'}</span>
      </button>

      {!collapsed && (
        <div className={styles.body}>
          {issues.length === 0 ? (
            <p className={styles.empty}>No issues for this configuration.</p>
          ) : (
            <ul className={styles.list}>
              {issues.map((issue) => (
                <li key={issue.id} className={styles.row}>
                  <SeverityTag severity={issue.severity} />
                  <div className={styles.desc}>{issue.description}</div>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </div>
  );
}
