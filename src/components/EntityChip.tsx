import { useState } from 'react';
import type { ElementRef } from '../types/common';
import styles from './EntityChip.module.css';

interface Props {
  ref: ElementRef;
}

export default function EntityChip({ ref }: Props) {
  const [copied, setCopied] = useState(false);

  const handleClick = () => {
    navigator.clipboard.writeText(ref.id);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <button
      type="button"
      className={styles.chip}
      onClick={handleClick}
      title={copied ? 'Copied to clipboard' : `Click to copy: ${ref.id}`}
      aria-label={`Copy entity ID ${ref.id}`}
    >
      <span className={styles.type}>{ref.type}</span>
      <span className={styles.separator}>:</span>
      <span className={styles.id}>{ref.id}</span>
    </button>
  );
}
