/**
 * WorkspaceLevel view — shows all packages in the workspace with summary metrics
 */

import { useModel } from '../../hooks/useModel';
import { useUIStore } from '../../store/uiStore';
import SeverityTag from '../../components/SeverityTag';
import {
  countNodeImplementationsForPackage,
  countLaunchDescriptionsForPackage,
  countIssuesForPackage,
  getFirstWorkspace,
} from '../../utils/packageHelpers';
import styles from './WorkspaceLevel.module.css';

export function WorkspaceLevel() {
  const model = useModel();
  const { navigateCodebase, openModal } = useUIStore();

  if (!model) return null;

  const workspace = getFirstWorkspace(model);
  if (!workspace) {
    return (
      <div className={styles.emptyState}>
        <p>No workspace found in the loaded model.</p>
      </div>
    );
  }

  if (workspace.packages.length === 0) {
    return (
      <div className={styles.emptyState}>
        <p>No packages found in this workspace.</p>
      </div>
    );
  }

  const handlePackageClick = (packageId: string) => {
    navigateCodebase({ type: 'package', packageId });
  };

  const handleDepGraphClick = () => {
    openModal({ type: 'package-deps', packageId: workspace.packages[0]?.id ?? '' });
  };

  return (
    <div className={styles.container}>
      <div className={styles.header}>
        <div className={styles.titleSection}>
          <h2 className={styles.title}>Workspace: {workspace.name}</h2>
        </div>
        <button className={styles.depGraphButton} onClick={handleDepGraphClick}>
          📊 Dependency Graph
        </button>
      </div>

      <div className={styles.packageGrid}>
        {workspace.packages.map((pkg) => {
          const nodeCount = countNodeImplementationsForPackage(model, pkg.name);
          const launchCount = countLaunchDescriptionsForPackage(model, pkg);
          const issueCount = countIssuesForPackage(model, pkg);

          return (
            <div
              key={pkg.id}
              className={styles.packageCard}
              onClick={() => handlePackageClick(pkg.id)}
              role="button"
              tabIndex={0}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  handlePackageClick(pkg.id);
                }
              }}
            >
              <div className={styles.cardHeader}>
                <div className={styles.packageName}>{pkg.name}</div>
                {issueCount > 0 && (
                  <div className={styles.issueBadge} title={`${issueCount} issue(s)`}>
                    {issueCount}
                  </div>
                )}
              </div>

              <div className={styles.cardMeta}>
                <span className={styles.metaItem}>{pkg.version}</span>
                <span className={styles.metaSeparator}>·</span>
                <span className={styles.metaItem}>{pkg.build_system}</span>
              </div>

              <div className={styles.cardCounts}>
                <div className={styles.countItem}>
                  <span className={styles.countLabel}>Nodes</span>
                  <span className={styles.countValue}>{nodeCount}</span>
                </div>
                <div className={styles.countItem}>
                  <span className={styles.countLabel}>Launches</span>
                  <span className={styles.countValue}>{launchCount}</span>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
