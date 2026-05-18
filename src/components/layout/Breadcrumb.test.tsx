import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Breadcrumb } from './Breadcrumb';
import { useUIStore } from '../../store/uiStore';
import { useModelStore } from '../../store/modelStore';
import type { Model } from '../../types/model';

// Minimal fixture
const createFixtureModel = (): Model => ({
  metamodel_version: '1.0.0',
  project_name: 'test_project',
  extraction_timestamp: '2026-05-18T12:00:00Z',
  workspaces: [
    {
      id: 'ws_1',
      name: 'test_workspace',
      path: '/workspace',
      ros_distro: 'humble',
      packages: [
        {
          id: 'pkg_1',
          name: 'test_pkg',
          version: '1.0.0',
          build_system: 'ament_cmake',
          path: '/workspace/src/test_pkg',
          files: [],
          provenance: { extraction_method: 'static_analysis', confidence: 1 },
        },
      ],
      provenance: { extraction_method: 'static_analysis', confidence: 1 },
    },
  ],
  node_implementations: [],
  launch_descriptions: [],
  execution_configurations: [],
  runtime: {
    nodes: [],
    publications: [],
    subscriptions: [],
    timers: [],
    parameters: [],
    topics: [],
  },
  issues: [],
  metrics: [],
  verification_results: [],
});

describe('Breadcrumb', () => {
  it('shows "Workspace" for workspace level', () => {
    useModelStore.setState({ model: createFixtureModel() });
    useUIStore.setState({ codebaseLevel: { type: 'workspace' } });

    render(<Breadcrumb />);
    expect(screen.getByText('Workspace')).toBeInTheDocument();
  });

  it('shows Workspace > package name for package level', () => {
    const model = createFixtureModel();
    useModelStore.setState({ model });
    useUIStore.setState({
      codebaseLevel: { type: 'package', packageId: 'pkg_1' },
    });

    render(<Breadcrumb />);
    expect(screen.getByText('Workspace')).toBeInTheDocument();
    expect(screen.getByText('test_pkg')).toBeInTheDocument();
    expect(screen.getByText('/')).toBeInTheDocument();
  });

  it('navigates to workspace when clicking breadcrumb', async () => {
    const user = userEvent.setup();
    const model = createFixtureModel();
    useModelStore.setState({ model });
    useUIStore.setState({
      codebaseLevel: { type: 'package', packageId: 'pkg_1' },
    });

    render(<Breadcrumb />);
    const workspaceLink = screen.getByRole('button', { name: 'Workspace' });

    await user.click(workspaceLink);

    const state = useUIStore.getState();
    expect(state.codebaseLevel.type).toBe('workspace');
  });
});
