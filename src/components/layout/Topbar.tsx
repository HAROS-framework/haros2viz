/**
 * Topbar - Shows project name, ROS distro, and extraction timestamp
 */

import { useModel } from '../../hooks/useModel';
import styles from './Topbar.module.css';

export function Topbar() {
  const model = useModel();

  if (!model) {
    return (
      <div className={styles.topbar}>
        <div className={styles.brand}>H2 haros2 / model viewer</div>
      </div>
    );
  }

  const workspace = model.layers.layer0.workspaces[0];
  const rosDist = workspace?.ros_distro || 'unknown';
  const extractDate = new Date(model.extraction_timestamp).toLocaleDateString();

  return (
    <div className={styles.topbar}>
      <div className={styles.brand}>H2 haros2 / model viewer</div>
      <div className={styles.info}>
        {model.project_name} · {rosDist} · {extractDate}
      </div>
    </div>
  );
}
