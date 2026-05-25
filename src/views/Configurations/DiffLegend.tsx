import { useDiff } from '../../hooks/useDiff';
import { useConfigurationStore } from '../../store/configurationStore';
import styles from './DiffLegend.module.css';

export function DiffLegend() {
  const activeId = useConfigurationStore((s) => s.activeConfigId);
  const compareId = useConfigurationStore((s) => s.compareConfigId);
  const diffMap = useDiff(activeId, compareId);

  if (!compareId || diffMap.size === 0) return null;

  const counts = { added: 0, removed: 0, changed: 0, unchanged: 0 };
  for (const status of diffMap.values()) counts[status]++;

  return (
    <div className={styles.legend} role="status" aria-label="Diff summary">
      {counts.added > 0 && (
        <span className={styles.added}>● Added ({counts.added})</span>
      )}
      {counts.removed > 0 && (
        <span className={styles.removed}>● Removed ({counts.removed})</span>
      )}
      {counts.changed > 0 && (
        <span className={styles.changed}>● Changed ({counts.changed})</span>
      )}
      {counts.unchanged > 0 && (
        <span className={styles.unchanged}>● Unchanged ({counts.unchanged})</span>
      )}
    </div>
  );
}
