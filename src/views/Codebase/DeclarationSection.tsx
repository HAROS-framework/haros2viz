import { useState } from 'react';
import styles from './DeclarationSection.module.css';

interface Props {
  title: string;
  count: number;
  defaultExpanded?: boolean;
  children?: React.ReactNode;
}

export default function DeclarationSection({ title, count, defaultExpanded = false, children }: Props) {
  const [expanded, setExpanded] = useState<boolean>(defaultExpanded ?? count > 0);

  const toggle = () => setExpanded((s) => !s);

  return (
    <section className={styles.section}>
      <button type="button" className={styles.header} onClick={toggle} aria-expanded={expanded}>
        <span className={styles.chev}>{expanded ? '▼' : '▶'}</span>
        <span className={styles.title}>{title}</span>
        <span className={styles.count}>({count})</span>
      </button>
      {expanded ? <div className={styles.body}>{children}</div> : null}
    </section>
  );
}
