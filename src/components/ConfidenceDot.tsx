import styles from './ConfidenceDot.module.css';

interface Props {
  confidence: number;
}

export default function ConfidenceDot({ confidence }: Props) {
  // Clamp confidence to 0-1 range
  const normalizedConfidence = Math.max(0, Math.min(1, confidence));
  const percentage = Math.round(normalizedConfidence * 100);

  // Determine color based on confidence level
  let colorClass: string;
  if (normalizedConfidence >= 0.85) {
    colorClass = styles.high;
  } else if (normalizedConfidence >= 0.6) {
    colorClass = styles.medium;
  } else {
    colorClass = styles.low;
  }

  return (
    <span
      className={`${styles.dot} ${colorClass}`}
      title={`Confidence: ${percentage}%`}
      data-testid="confidence-dot"
    />
  );
}
