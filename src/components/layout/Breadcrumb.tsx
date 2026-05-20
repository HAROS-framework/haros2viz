/**
 * Breadcrumb component for Codebase view navigation
 */

import { useUIStore } from '../../store/uiStore';
import { useModel } from '../../hooks/useModel';
import { findPackageById } from '../../utils/packageHelpers';
import styles from './Breadcrumb.module.css';

export function Breadcrumb() {
  const { codebaseLevel, navigateCodebase } = useUIStore();
  const model = useModel();

  if (!model) return null;

  const handleWorkspaceClick = () => {
    navigateCodebase({ type: 'workspace' });
  };

  if (codebaseLevel.type === 'workspace') {
    return (
      <div className={styles.breadcrumb}>
        <span className={styles.item}>Workspace</span>
      </div>
    );
  }

  if (codebaseLevel.type === 'package') {
    const pkg = findPackageById(model, codebaseLevel.packageId);
    if (!pkg) {
      return (
        <div className={styles.breadcrumb}>
          <span className={styles.item}>Workspace</span>
        </div>
      );
    }

    return (
      <div className={styles.breadcrumb}>
        <button className={styles.clickable} onClick={handleWorkspaceClick}>
          Workspace
        </button>
        <span className={styles.separator}>/</span>
        <span className={styles.item}>{pkg.name}</span>
      </div>
    );
  }

  if (codebaseLevel.type === 'nodeImpl') {
    const pkg = findPackageById(model, codebaseLevel.packageId);
    return (
      <div className={styles.breadcrumb}>
        <button className={styles.clickable} onClick={handleWorkspaceClick}>
          Workspace
        </button>
        <span className={styles.separator}>/</span>
        <button className={styles.clickable} onClick={() => navigateCodebase({ type: 'package', packageId: codebaseLevel.packageId })}>
          {pkg?.name ?? codebaseLevel.packageId}
        </button>
        <span className={styles.separator}>/</span>
        <span className={styles.item}>{codebaseLevel.nodeImplId}</span>
      </div>
    );
  }

  // For future levels (launch, nodeImpl), render breadcrumb with more items
  return (
    <div className={styles.breadcrumb}>
      <button className={styles.clickable} onClick={handleWorkspaceClick}>
        Workspace
      </button>
      <span className={styles.separator}>/</span>
      <span className={styles.item}>Codebase</span>
    </div>
  );
}
