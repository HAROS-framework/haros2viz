import styles from './EmptyGraphState.module.css';

interface Props {
  reason: 'no-model' | 'no-config' | 'needs-compute' | 'no-nodes' | 'error';
  message?: string;
}

const MESSAGES: Record<Props['reason'], string> = {
  'no-model': 'Load a HAROS2 model to explore configurations.',
  'no-config': 'Select a configuration from the Base dropdown above.',
  'needs-compute': 'Click Compute in the sidebar to resolve this configuration.',
  'no-nodes': 'This configuration resolves to zero running nodes.',
  'error': 'Resolution failed.',
};

export function EmptyGraphState({ reason, message }: Props) {
  return (
    <div className={styles.container}>
      <div className={styles.icon}>⬡</div>
      <p className={styles.message}>{message ?? MESSAGES[reason]}</p>
    </div>
  );
}
