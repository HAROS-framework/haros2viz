import { describe, it, expect, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { CodebaseView } from '../CodebaseView';
import { useModelStore } from '../../store/modelStore';
import { useUIStore } from '../../store/uiStore';
import type { Model } from '../../types/model';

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
  node_implementations: [
    {
      id: 'ni_1',
      package: 'test_pkg',
      executable: 'test_node',
      node_type: 'standard',
      language: 'cpp',
      publishers: [],
      subscriptions: [],
      service_servers: [],
      service_clients: [],
      action_servers: [],
      action_clients: [],
      timers: [],
      parameters: [],
      provenance: { extraction_method: 'static_analysis', confidence: 1 },
    },
  ],
  launch_descriptions: [
    {
        id: 'launch_1',
        launch_file_id: '/workspace/src/test_pkg/launch/test_launch.py',
        format: 'python',
        actions: {},
        launch_sequence: [],
        provenance: { extraction_method: 'static_analysis', confidence: 1 }
    },
  ],
  execution_configurations: [],
  runtime: {
    nodes: [],
    publications: [],
    subscriptions: [],
    timers: [],
    parameters: [],
    topics: [],
  },
  issues: [
    {
      id: 'issue_1',
      severity: 'error',
      category: 'communication',
      description: 'Test issue',
      affected_entities: [],
      location: {
        file_path: '/workspace/src/test_pkg/src/test_node.cpp',
        line_start: 10,
      },
      analysis_tool: 'test_tool',
      analysis_timestamp: '2026-05-18T12:00:00Z',
    },
  ],
  metrics: [],
  verification_results: [],
});

describe('CodebaseView', () => {
  beforeEach(() => {
    useModelStore.setState({ model: createFixtureModel() });
    useUIStore.setState({
      codebaseLevel: { type: 'workspace' },
      activeModal: null,
    });
  });

  it('renders workspace shell with breadcrumb and package card', () => {
    render(<CodebaseView />);

    expect(screen.getByText('Workspace')).toBeInTheDocument();
    expect(screen.getByText('Workspace: test_workspace')).toBeInTheDocument();
    expect(screen.getByText('test_pkg')).toBeInTheDocument();
    expect(screen.getByText('Launches')).toBeInTheDocument();
    expect(screen.getByText('Nodes')).toBeInTheDocument();
  });

  it('navigates to package detail when a package card is clicked', async () => {
    const user = userEvent.setup();
    render(<CodebaseView />);

    const packageCard = screen
      .getAllByRole('button')
      .find((button) => button.textContent?.includes('test_pkg'));
    expect(packageCard).toBeDefined();

    await user.click(packageCard!);

    expect(useUIStore.getState().codebaseLevel.type).toBe('package');
    expect(
      screen.getByRole('heading', { level: 2, name: /test_pkg/i })
    ).toBeInTheDocument();
    expect(screen.getByText('Launch Files (1)')).toBeInTheDocument();
    expect(screen.getByText('Node Implementations (1)')).toBeInTheDocument();
    expect(screen.getByText('Package Issues')).toBeInTheDocument();
  });

  it('returns to workspace overview when breadcrumb workspace item is clicked', async () => {
    const user = userEvent.setup();
    useUIStore.setState({ codebaseLevel: { type: 'package', packageId: 'pkg_1' } });
    render(<CodebaseView />);

    const workspaceLink = screen.getByRole('button', { name: 'Workspace' });
    await user.click(workspaceLink);

    expect(useUIStore.getState().codebaseLevel.type).toBe('workspace');
    expect(screen.getByText('Workspace: test_workspace')).toBeInTheDocument();
  });

  it('shows an error state for invalid package IDs', () => {
    useUIStore.setState({ codebaseLevel: { type: 'package', packageId: 'invalid_pkg' } });
    render(<CodebaseView />);

    expect(screen.getByText('Package "invalid_pkg" not found.')).toBeInTheDocument();
  });

  it('opens the dependency modal from the workspace header', async () => {
    const user = userEvent.setup();
    render(<CodebaseView />);

    const depButton = screen.getByRole('button', { name: /dependency graph/i });
    await user.click(depButton);

    expect(useUIStore.getState().activeModal?.type).toBe('package-deps');
    expect(
      screen.getByText('Package Dependencies — test_pkg')
    ).toBeInTheDocument();
  });
});
