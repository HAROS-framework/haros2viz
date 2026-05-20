// src/views/Codebase/index.tsx
import { useModel } from '../../hooks/useModel';
import { useUIStore } from '../../store/uiStore';
import { ModelLoader } from '../../components/ModelLoader';
import { WorkspaceLevel } from './WorkspaceLevel';
import { PackageDetail } from './PackageDetail';
import LaunchTreeView from './LaunchTreeView';
import NodeImplView from './NodeImplView';

export function CodebaseView() {
  const model = useModel();
  const codebaseLevel = useUIStore((s) => s.codebaseLevel);

  if (!model) return <ModelLoader />;

  switch (codebaseLevel.type) {
    case 'workspace': return <WorkspaceLevel />;
    case 'package':   return <PackageDetail />;
    case 'launch':    return <LaunchTreeView />;
    case 'nodeImpl':  return <NodeImplView />;
  }
}