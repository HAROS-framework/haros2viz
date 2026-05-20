import { render, screen } from '@testing-library/react';
import { useModelStore } from '../../../store/modelStore';
import { useUIStore } from '../../../store/uiStore';
import NodeImplView from '../NodeImplView';
import { buildNodeImplementation, buildPublisherDeclaration, makeSource, makeCondition } from '../../../test/factories';

describe('NodeImplView', () => {
  beforeEach(() => {
    const node = buildNodeImplementation({
      id: 'ni_test',
      executable: 'camera_node',
      package: 'test_pkg',
      language: 'cpp',
      node_type: 'standard',
      publishers: [
        buildPublisherDeclaration({
          id: 'pub_cam',
          topic_name: 'image_raw',
          message_type: 'sensor_msgs/msg/Image',
          creation_conditions: [makeCondition()],
          callback_info: { type: 'subscription', function_name: 'on_publish', source_location: makeSource('src/camera.cpp', 45) },
          provenance: { extraction_method: 'static_analysis', confidence: 0.9 },
        }),
      ],
      subscriptions: [],
      timers: [],
      parameters: [],
      service_servers: [],
      service_clients: [],
      action_servers: [],
      action_clients: [],
    });

    const model = {
      metamodel_version: '1.0.0',
      project_name: 'test',
      extraction_timestamp: new Date().toISOString(),
      workspaces: [],
      node_implementations: [node],
      launch_descriptions: [],
      execution_configurations: [],
      runtime: { nodes: [], publications: [], subscriptions: [], timers: [], parameters: [], topics: [] },
      issues: [],
      metrics: [],
      verification_results: [],
    } as any;

    useModelStore.setState({ model });
    useUIStore.setState({ codebaseLevel: { type: 'nodeImpl', packageId: 'test_pkg', nodeImplId: 'ni_test' } });
  });

  it('collapses empty sections by default', () => {
    render(<NodeImplView />);

    // Subscribers section has count=0, so its button must start collapsed
    const subscribersBtn = screen.getByRole('button', { name: /Subscribers/i });
    expect(subscribersBtn).toHaveAttribute('aria-expanded', 'false');

    // Publishers section has count=1, so its button must start expanded
    const publishersBtn = screen.getByRole('button', { name: /Publishers/i });
    expect(publishersBtn).toHaveAttribute('aria-expanded', 'true');
  });

  it('renders sections and declaration details', () => {
    render(<NodeImplView />);

    expect(screen.getByText('Publishers')).toBeInTheDocument();
    expect(screen.getByText('Subscribers')).toBeInTheDocument();

    // condition rendered human-readable
    expect(screen.getByText(/arg\(use_camera\) == "true"/)).toBeInTheDocument();

    // source location displayed
    expect(screen.getByText('src/camera.cpp:45')).toBeInTheDocument();
  });
});
