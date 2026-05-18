import '@testing-library/jest-dom';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, it, beforeEach, expect } from 'vitest';
import { IssuesView } from './IssuesView';
import { useModelStore } from '../store/modelStore';
import { useUIStore } from '../store/uiStore';
import type { Model } from '../types/model';

const mockModel: Model = {
  metamodel_version: '1.0.0',
  project_name: 'test-project',
  extraction_timestamp: '2026-05-15T12:00:00Z',
  workspaces: [],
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
  issues: [
    {
      id: 'issue_001',
      severity: 'critical',
      category: 'communication',
      description: 'Critical publisher/subscriber mismatch',
      affected_entities: [{ type: 'publication', id: 'pub_1' }],
      location: { file_path: 'src/example.cpp', line_start: 42 },
      analysis_tool: 'haros_type_checker',
      analysis_timestamp: '2026-05-15T12:01:00Z',
      execution_configuration_id: 'config_production',
      metadata: { publisher_type: 'sensor_msgs/msg/Imu' },
    },
    {
      id: 'issue_002',
      severity: 'info',
      category: 'standards_compliance',
      description: 'Node name should be snake_case',
      affected_entities: [{ type: 'node', id: 'node_camera_driver' }],
      location: undefined,
      analysis_tool: 'haros_conventions',
      analysis_timestamp: '2026-05-15T12:02:00Z',
      execution_configuration_id: null,
      metadata: {},
    },
  ],
  metrics: [],
  verification_results: [],
};

describe('IssuesView', () => {
  beforeEach(() => {
    useModelStore.setState({ model: mockModel });
    useUIStore.setState({
      issueFilters: { scope: 'all', severity: 'all', category: 'all' },
    });
  });

  it('renders issue summary and all available issues', async () => {
    const user = userEvent.setup();
    render(<IssuesView />);

    const countElements = screen.getAllByText('2', { selector: '.sum-stat strong' });
    const totalElement = countElements.find((el) =>
      el.closest('.sum-stat')?.textContent?.includes('total')
    );
    const visibleElement = countElements.find((el) =>
      el.closest('.sum-stat')?.textContent?.includes('visible')
    );

    expect(totalElement).toBeDefined();
    expect(visibleElement).toBeDefined();
    expect(screen.getByText('CRITICAL')).toBeInTheDocument();
    
    // Expand the first issue to see its details
    const issueRow = screen.getAllByRole('button', { name: /collapse|expand/i })[0];
    await user.click(issueRow);
    
    expect(screen.getByText('communication', { selector: '.cat-tag' })).toBeInTheDocument();
    expect(screen.getByText('Node name should be snake_case')).toBeInTheDocument();
  });
});
