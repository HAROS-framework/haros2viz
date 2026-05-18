/**
 * PackageDepsModal — shows package dependencies
 */

import { useMemo } from 'react';
import { useModel } from '../../hooks/useModel';
import { useUIStore } from '../../store/uiStore';
import {
  getFirstWorkspace,
  findPackageById,
} from '../../utils/packageHelpers';
import styles from './PackageDepsModal.module.css';

export function PackageDepsModal() {
  const model = useModel();
  const { activeModal } = useUIStore();

  if (!model) {
    return <div className={styles.empty}>No model loaded.</div>;
  }

  const workspace = getFirstWorkspace(model);
  if (!workspace || workspace.packages.length === 0) {
    return <div className={styles.empty}>No packages in workspace.</div>;
  }

  // For Phase 2, use a simple heuristic: packages that share file paths or have overlapping names
  // This is a placeholder; a full dependency resolver would analyze build files
  const dependencyMap = useMemo(() => {
    const map = new Map<string, Set<string>>();

    workspace.packages.forEach((pkg) => {
      if (!map.has(pkg.name)) {
        map.set(pkg.name, new Set());
      }
    });

    // Simple heuristic: no explicit dependencies in the example model
    // In a real scenario, this would parse build files (CMakeLists.txt, package.xml, etc.)
    return map;
  }, [workspace]);

  const selectedPackage =
    activeModal?.type === 'package-deps' && activeModal.packageId
      ? findPackageById(model, activeModal.packageId)
      : undefined;

  const title = selectedPackage
    ? `Package Dependencies — ${selectedPackage.name}`
    : 'Package Dependencies';

  return (
    <div className={styles.container}>
      <div className={styles.title}>{title}</div>
      <div className={styles.info}>
        <p>
          Phase 2 shows available packages. Full dependency resolution requires parsing build files.
        </p>
        {selectedPackage ? (
          <p>
            Viewing dependencies for <strong>{selectedPackage.name}</strong>.
          </p>
        ) : null}
      </div>
      <div className={styles.packageList}>
        {workspace.packages.map((pkg) => {
          const deps = dependencyMap.get(pkg.name) || new Set();
          return (
            <div key={pkg.id} className={styles.packageNode}>
              <div className={styles.packageNodeName}>{pkg.name}</div>
              {deps.size > 0 && (
                <div className={styles.dependencies}>
                  {Array.from(deps).map((depName) => (
                    <div key={depName} className={styles.dependency}>
                      → {depName}
                    </div>
                  ))}
                </div>
              )}
              {deps.size === 0 && (
                <div className={styles.noDeps}>(no dependencies)</div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
