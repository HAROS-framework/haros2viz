import type { IssueSeverity } from '../types/layer6';
import styles from './SeverityTag.module.css';

interface Props {
  severity: IssueSeverity;
}

export default function SeverityTag({ severity }: Props) {
  const labels: Record<IssueSeverity, string> = {
    critical: 'CRITICAL',
    error: 'ERROR',
    warning: 'WARNING',
    info: 'INFO',
    style: 'STYLE',
  };

  return (
    <span className={`${styles.tag} ${styles[`severity-${severity}`]}`} data-testid="severity-tag">
      {labels[severity]}
    </span>
  );
}
