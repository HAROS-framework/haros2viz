import { useState } from 'react';
import styles from './SourceLocation.module.css';
import type { SourceRef } from '../types/common';

interface SourceLocationProps {
  source?: SourceRef;
}

function formatSource(source?: SourceRef) {
  if (!source || !source.file_path) return 'unknown location';
  const line = source.line_start != null ? `:${source.line_start}` : '';
  return `${source.file_path}${line}`;
}

export default function SourceLocation({ source }: SourceLocationProps) {
  const [copied, setCopied] = useState(false);
  const text = formatSource(source);

  const handleClick = async () => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 1000);
    } catch (e) {
      // ignore clipboard failures in UI
    }
  };

  return (
    <button
      type="button"
      className={styles.root}
      onClick={handleClick}
      title={copied ? 'copied!' : `Copy ${text}`}
      aria-label={copied ? 'copied' : `Copy source location ${text}`}
    >
      <span className={styles.text}>{copied ? 'copied!' : text}</span>
    </button>
  );
}
