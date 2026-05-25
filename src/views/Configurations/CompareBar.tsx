import { useModelStore } from '../../store/modelStore';
import { useConfigurationStore } from '../../store/configurationStore';
import styles from './CompareBar.module.css';

export function CompareBar() {
  const model = useModelStore((s) => s.model);
  const activeId = useConfigurationStore((s) => s.activeConfigId);
  const compareId = useConfigurationStore((s) => s.compareConfigId);
  const setActive = useConfigurationStore((s) => s.setActiveConfig);
  const setCompare = useConfigurationStore((s) => s.setCompareConfig);
  const userConfigs = useConfigurationStore((s) => s.userConfigs);

  const allConfigs = [
    ...(model?.execution_configurations ?? []),
    ...(userConfigs ?? []),
  ];

  return (
    <div className={styles.bar}>
      <label className={styles.label} htmlFor="base-config-select">
        Base
      </label>
      <select
        id="base-config-select"
        className={styles.select}
        value={activeId ?? ''}
        onChange={(e) => setActive(e.target.value || null)}
      >
        <option value="">— select —</option>
        {allConfigs.map((c) => (
          <option key={c.id} value={c.id}>
            {c.name}
          </option>
        ))}
      </select>

      <span className={styles.vs}>vs</span>

      <label className={styles.label} htmlFor="compare-config-select">
        Compare
      </label>
      <select
        id="compare-config-select"
        className={styles.select}
        value={compareId ?? ''}
        onChange={(e) => setCompare(e.target.value || null)}
      >
        <option value="">— none —</option>
        {allConfigs.map((c) => (
          <option key={c.id} value={c.id}>
            {c.name}
          </option>
        ))}
      </select>
    </div>
  );
}
