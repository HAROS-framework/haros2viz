
import styles from './TreeNode.module.css'

interface Props { isOpen: boolean; onToggle: () => void; hasChildren: boolean }

export default function TreeToggle({ isOpen, onToggle, hasChildren }: Props) {
  if (!hasChildren) return <span className={styles.leaf} />
  return (
    <button
      aria-label={isOpen ? 'Collapse' : 'Expand'}
      aria-expanded={isOpen}
      className={styles.toggle}
      onClick={(e) => { e.stopPropagation(); onToggle() }}
    >
      {isOpen ? '▾' : '▸'}
    </button>
  )
}
