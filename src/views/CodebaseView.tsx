/**
 * Codebase View — for exploring packages, launch files, and node implementations
 */

import { useModel } from '../hooks/useModel';
import { useUIStore } from '../store/uiStore';
import { ModelLoader } from '../components/ModelLoader';
import { Breadcrumb } from '../components/layout/Breadcrumb';
import { Modal } from '../components/layout/Modal';
import { WorkspaceLevel } from './Codebase/WorkspaceLevel';
import { PackageDetail } from './Codebase/PackageDetail';
import { PackageDepsModal } from './Codebase/PackageDepsModal';
import styles from './Codebase/CodebaseView.module.css';

export function CodebaseView() {
  const model = useModel();
  const { codebaseLevel, activeModal, closeModal } = useUIStore();

  if (!model) {
    return <ModelLoader />;
  }

  const isDepsModalOpen = activeModal?.type === 'package-deps';

  const renderMainContent = () => {
    if (codebaseLevel.type === 'workspace') {
      return <WorkspaceLevel />;
    }

    if (codebaseLevel.type === 'package') {
      return <PackageDetail />;
    }

    // For launch and nodeImpl, show placeholders for now
    if (codebaseLevel.type === 'launch') {
      return (
        <div className={styles.placeholder}>
          <p>Launch tree view — Phase 3</p>
        </div>
      );
    }

    if (codebaseLevel.type === 'nodeImpl') {
      return (
        <div className={styles.placeholder}>
          <p>Node implementation view — Phase 4</p>
        </div>
      );
    }

    return <WorkspaceLevel />;
  };

  return (
    <div className={styles.codebaseContainer}>
      <div className={styles.breadcrumbSection}>
        <Breadcrumb />
      </div>
      <div className={styles.contentSection}>{renderMainContent()}</div>

      <Modal
        isOpen={isDepsModalOpen}
        onClose={closeModal}
        title="Package Dependencies"
      >
        <PackageDepsModal />
      </Modal>
    </div>
  );
}
