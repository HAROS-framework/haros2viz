/**
 * PackageDetail view — shows launch files, node implementations, and issues for a package
 */

import { useMemo } from 'react';
import { useModel } from '../../hooks/useModel';
import { useUIStore } from '../../store/uiStore';
import SeverityTag from '../../components/SeverityTag';
import {
  getNodeImplementationsForPackage,
  getLaunchDescriptionsForPackage,
  getIssuesForPackage,
  findPackageById,
} from '../../utils/packageHelpers';
import styles from './PackageDetail.module.css';

export function PackageDetail() {
  const model = useModel();
  const { codebaseLevel, navigateCodebase } = useUIStore();

  const pkg =
    model && codebaseLevel.type === 'package'
      ? findPackageById(model, codebaseLevel.packageId)
      : null;

  const nodeImpls = useMemo(
    () => (model && pkg ? getNodeImplementationsForPackage(model, pkg.name) : []),
    [model, pkg]
  );

  const launchDescs = useMemo(
    () => (model && pkg ? getLaunchDescriptionsForPackage(model, pkg) : []),
    [model, pkg]
  );

  const packageIssues = useMemo(
    () => (model && pkg ? getIssuesForPackage(model, pkg) : []),
    [model, pkg]
  );

  const issueCounts = useMemo(
    () => ({
      critical: packageIssues.filter((i) => i.severity === 'critical').length,
      error:    packageIssues.filter((i) => i.severity === 'error').length,
      warning:  packageIssues.filter((i) => i.severity === 'warning').length,
      info:     packageIssues.filter((i) => i.severity === 'info').length,
    }),
    [packageIssues]
  );

  if (!model || codebaseLevel.type !== 'package') {
    return (
      <div className={styles.emptyState}>
        <p>Package not found or invalid state.</p>
      </div>
    );
  }

  if (!pkg) {
    return (
      <div className={styles.emptyState}>
        <p>Package "{codebaseLevel.packageId}" not found.</p>
      </div>
    );
  }

  const handleLaunchClick = (launchDescId: string) => {
    navigateCodebase({
      type: 'launch',
      packageId: pkg.id,
      launchDescId,
    });
  };

  const handleNodeImplClick = (nodeImplId: string) => {
    navigateCodebase({
      type: 'nodeImpl',
      packageId: pkg.id,
      nodeImplId,
    });
  };

  return (
    <div className={styles.container}>
      <div className={styles.header}>
        <h2 className={styles.packageName}>{pkg.name}</h2>
        <div className={styles.meta}>
          <span>{pkg.version}</span>
          <span>·</span>
          <span>{pkg.build_system}</span>
        </div>
      </div>

      <div className={styles.contentGrid}>
        {/* Left column: Launch files */}
        <div className={styles.column}>
          <h3 className={styles.columnTitle}>Launch Files ({launchDescs.length})</h3>
          {launchDescs.length === 0 ? (
            <div className={styles.emptyColumn}>
              <p>No launch files found for this package.</p>
            </div>
          ) : (
            <div className={styles.list}>
              {launchDescs.map((ld) => (
                <div
                  key={ld.id}
                  className={styles.listItem}
                  onClick={() => handleLaunchClick(ld.id)}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      handleLaunchClick(ld.id);
                    }
                  }}
                >
                  <div className={styles.itemName}>{ld.launch_file_id}</div>
                  <div className={styles.itemMeta}>
                    <span className={styles.badge}>{ld.format}</span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Right column: Node implementations */}
        <div className={styles.column}>
          <h3 className={styles.columnTitle}>Node Implementations ({nodeImpls.length})</h3>
          {nodeImpls.length === 0 ? (
            <div className={styles.emptyColumn}>
              <p>No node implementations found for this package.</p>
            </div>
          ) : (
            <div className={styles.list}>
              {nodeImpls.map((ni) => (
                <div
                  key={ni.id}
                  className={styles.listItem}
                  onClick={() => handleNodeImplClick(ni.id)}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      handleNodeImplClick(ni.id);
                    }
                  }}
                >
                  <div className={styles.itemName}>{ni.executable}</div>
                  <div className={styles.itemMeta}>
                    <span className={styles.badge}>{ni.node_type}</span>
                    <span className={styles.badge}>{ni.language}</span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Issues summary panel */}
      {packageIssues.length > 0 && (
        <div className={styles.issuesPanel}>
          <h3 className={styles.issuesPanelTitle}>Package Issues</h3>
          <div className={styles.issuesSummary}>
            {issueCounts.critical > 0 && (
              <div className={styles.issueCount}>
                <SeverityTag severity="critical" />
                <span>{issueCounts.critical}</span>
              </div>
            )}
            {issueCounts.error > 0 && (
              <div className={styles.issueCount}>
                <SeverityTag severity="error" />
                <span>{issueCounts.error}</span>
              </div>
            )}
            {issueCounts.warning > 0 && (
              <div className={styles.issueCount}>
                <SeverityTag severity="warning" />
                <span>{issueCounts.warning}</span>
              </div>
            )}
            {issueCounts.info > 0 && (
              <div className={styles.issueCount}>
                <SeverityTag severity="info" />
                <span>{issueCounts.info}</span>
              </div>
            )}
          </div>
          <div className={styles.issuesList}>
            {packageIssues.slice(0, 3).map((issue) => (
              <div key={issue.id} className={styles.issueRow}>
                <SeverityTag severity={issue.severity} />
                <span className={styles.issueDesc}>{issue.description.substring(0, 80)}...</span>
              </div>
            ))}
            {packageIssues.length > 3 && (
              <div className={styles.moreIssues}>
                +{packageIssues.length - 3} more issues
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
