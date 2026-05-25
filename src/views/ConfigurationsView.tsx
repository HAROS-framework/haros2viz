/**
 * Configurations View — for building and viewing configurations
 * TODO: Implement in Phase 6
 */

import { useEffect } from 'react';
import { useModelStore } from '../store/modelStore';
import { useConfigurationStore } from '../store/configurationStore';
import { useResolved } from '../hooks/useResolved';
import { useDiff } from '../hooks/useDiff';
import { CompareBar } from './Configurations/CompareBar';
import { CommandSidebar } from './Configurations/CommandSidebar';
import { ComputedGraph } from './Configurations/ComputedGraph';
import { DiffLegend } from './Configurations/DiffLegend';
import { IssuesSummaryPanel } from './Configurations/IssuesSummaryPanel';
import { EmptyGraphState } from './Configurations/EmptyGraphState';
import { ModelLoader } from '../components/ModelLoader';
import styles from './ConfigurationsView.module.css';

export default function ConfigurationsView() {
  const model = useModelStore((s) => s.model);
  const activeId = useConfigurationStore((s) => s.activeConfigId);
  const compareId = useConfigurationStore((s) => s.compareConfigId);
  const setActive = useConfigurationStore((s) => s.setActiveConfig);
  const userConfigs = useConfigurationStore((s) => s.userConfigs);

  useEffect(() => {
    if (!model) return;
    if (activeId) return;

    const allConfigs = [...model.execution_configurations, ...(userConfigs ?? [])];
    if (allConfigs.length > 0) {
      setActive(allConfigs[0].id);
    }
  }, [model, activeId, setActive, userConfigs]);

  const resolvedState = useResolved(activeId);
  const diffMap = useDiff(activeId, compareId);

  if (!model) {
    return (
      <div className={styles.centred}>
        <ModelLoader />
      </div>
    );
  }

  let graphContent: React.ReactNode;

  switch (resolvedState.status) {
    case 'no-config':
      graphContent = <EmptyGraphState reason="no-config" />;
      break;

    case 'needs-compute':
      graphContent = <EmptyGraphState reason="needs-compute" />;
      break;

    case 'pre-resolved':
    case 'cached': {
      const gd = resolvedState.graphData;
      if (gd.nodes.length === 0 && gd.topics.length === 0) {
        graphContent = <EmptyGraphState reason="no-nodes" />;
      } else {
        graphContent = <ComputedGraph graphData={gd} diffMap={diffMap} />;
      }
      break;
    }

    case 'error':
      graphContent = <EmptyGraphState reason="error" message={resolvedState.message} />;
      break;

    default:
      graphContent = <EmptyGraphState reason="no-config" />;
  }

  return (
    <div className={styles.view}>
      <CompareBar />

      {compareId && <DiffLegend />}

      <div className={styles.workspace}>
        <CommandSidebar resolvedState={resolvedState} />

        <div className={styles.graphArea}>
          {graphContent}
          <IssuesSummaryPanel />
        </div>
      </div>
    </div>
  );
}
