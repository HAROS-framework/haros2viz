import { useState } from 'react';
import { useModelStore } from '../../store/modelStore';
import { useConfigurationStore } from '../../store/configurationStore';
import { useComputeConfig } from '../../hooks/useResolved';
import type { ResolvedState } from '../../hooks/useResolved';
import styles from './CommandSidebar.module.css';

interface Props {
  resolvedState: ResolvedState;
}

export function CommandSidebar({ resolvedState }: Props) {
  const collapsed = useConfigurationStore((s) => s.sidebarCollapsed);
  const toggle = useConfigurationStore((s) => s.toggleSidebar);
  const activeId = useConfigurationStore((s) => s.activeConfigId);
  const userConfigs = useConfigurationStore((s) => s.userConfigs);
  const model = useModelStore((s) => s.model);
  const computeConfig = useComputeConfig();
  const [computing, setComputing] = useState(false);
  const [computeError, setComputeError] = useState<string | null>(null);

  const allConfigs = [
    ...(model?.execution_configurations ?? []),
    ...(userConfigs ?? []),
  ];
  const activeConfig = allConfigs.find((c) => c.id === activeId);
  const commands = activeConfig?.execution_commands ?? [];

  async function handleCompute() {
    if (!activeId) return;
    setComputing(true);
    setComputeError(null);
    try {
      await computeConfig(activeId);
    } catch (err) {
      setComputeError(err instanceof Error ? err.message : 'Resolver error');
    } finally {
      setComputing(false);
    }
  }

  return (
    <aside className={`${styles.sidebar} ${collapsed ? styles.collapsed : ''}`}>
      <button
        className={styles.toggleBtn}
        onClick={toggle}
        aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
        title={collapsed ? 'Expand' : 'Collapse'}
      >
        {collapsed ? '›' : '‹'}
      </button>

      {!collapsed && (
        <div className={styles.content}>
          <div className={styles.sectionTitle}>Commands</div>

          {commands.length === 0 && <p className={styles.empty}>No commands.</p>}

          {commands.map((cmd, i) => (
            <div key={i} className={styles.command}>
              <span className={styles.cmdType}>{cmd.type}</span>
              <div className={styles.cmdTarget}>
                {cmd.type === 'launch'
                  ? cmd.launch_file
                  : `${cmd.package}/${cmd.executable}`}
              </div>
              {cmd.arguments && Object.keys(cmd.arguments).length > 0 && (
                <div className={styles.args}>
                  {Object.entries(cmd.arguments).map(([key, value]) => (
                    <span key={key} className={styles.arg}>
                      {key}={value}
                    </span>
                  ))}
                </div>
              )}
            </div>
          ))}

          {resolvedState.status === 'needs-compute' && (
            <div className={styles.computeArea}>
              <button
                className={styles.computeBtn}
                onClick={handleCompute}
                disabled={computing}
              >
                {computing ? 'Computing…' : 'Compute'}
              </button>
              {computeError && (
                <div className={styles.computeError}>{computeError}</div>
              )}
            </div>
          )}
        </div>
      )}
    </aside>
  );
}
