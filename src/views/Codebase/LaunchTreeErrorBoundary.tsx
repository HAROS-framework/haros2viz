import { Component } from 'react'
import type { ReactNode, ErrorInfo } from 'react'
import styles from './LaunchTreeView.module.css'

interface Props  { children: ReactNode }
interface State  { error: Error | null }

export default class LaunchTreeErrorBoundary extends Component<Props, State> {
  state: State = { error: null }

  static getDerivedStateFromError(error: Error): State {
    return { error }
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('[LaunchTree] render error:', error, info.componentStack)
  }

  render() {
    if (this.state.error) {
      return (
        <div className={styles.errorState}>
          <div className={styles.errorTitle}>Failed to render launch tree</div>
          <div className={styles.errorDetail}>{this.state.error.message}</div>
          <button
            className={styles.errorReset}
            onClick={() => this.setState({ error: null })}
          >
            Retry
          </button>
        </div>
      )
    }
    return this.props.children
  }
}