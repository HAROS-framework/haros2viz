/**
 * TabBar - Navigation tabs with badge counts
 */

import { useNavigate, useLocation } from 'react-router-dom';
import { useModel } from '../../hooks/useModel';
import styles from './TabBar.module.css';

export function TabBar() {
  const navigate = useNavigate();
  const location = useLocation();
  const model = useModel();

  const tabs = [
    {
      id: 'codebase',
      label: 'Codebase',
      path: '/codebase',
      badge: null,
    },
    {
      id: 'configurations',
      label: 'Configurations',
      path: '/configurations',
      badge: model ? model.layers.layer3.execution_configurations.length : 0,
    },
    {
      id: 'issues',
      label: 'Issues',
      path: '/issues',
      badge: model ? model.layers.layer6.issues.length : 0,
      hasCritical: model ? model.layers.layer6.issues.some((i) => i.severity === 'critical') : false,
    },
  ];

  const isActive = (path: string) => location.pathname.startsWith(path);

  return (
    <div className={styles.tabBar}>
      {tabs.map((tab) => (
        <button
          key={tab.id}
          className={`${styles.tab} ${isActive(tab.path) ? styles.active : ''}`}
          onClick={() => navigate(tab.path)}
        >
          <span className={styles.label}>{tab.label}</span>
          {tab.badge !== null && tab.badge > 0 && (
            <span
              className={`${styles.badge} ${tab.hasCritical ? styles.criticalBadge : ''}`}
            >
              {tab.badge}
            </span>
          )}
        </button>
      ))}
    </div>
  );
}
