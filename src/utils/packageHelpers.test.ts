import { describe, it, expect, beforeEach } from 'vitest';
import type { Model } from '../types/model';
import {
  countNodeImplementationsForPackage,
  countLaunchDescriptionsForPackage,
  countIssuesForPackage,
  getNodeImplementationsForPackage,
  getIssuesForPackage,
  findPackageById,
} from './packageHelpers';

// Minimal fixture model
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

describe('packageHelpers', () => {
  let model: Model;

  beforeEach(() => {
    model = createFixtureModel();
  });

  describe('countNodeImplementationsForPackage', () => {
    it('counts node implementations for a package', () => {
      const count = countNodeImplementationsForPackage(model, 'test_pkg');
      expect(count).toBe(1);
    });

    it('returns 0 for non-existent package', () => {
      const count = countNodeImplementationsForPackage(model, 'non_existent');
      expect(count).toBe(0);
    });
  });

  describe('countIssuesForPackage', () => {
    it('counts issues scoped to a package by path matching', () => {
      const pkg = model.workspaces[0].packages[0];
      const count = countIssuesForPackage(model, pkg);
      expect(count).toBe(1);
    });

    it('ignores issues without location', () => {
      const pkg = model.workspaces[0].packages[0];
      model.issues.push({
        id: 'issue_2',
        severity: 'warning',
        category: 'architecture',
        description: 'No location issue',
        affected_entities: [],
        location: null,
        analysis_tool: 'test_tool',
        analysis_timestamp: '2026-05-18T12:00:00Z',
      });
      const count = countIssuesForPackage(model, pkg);
      expect(count).toBe(1); // Still only the first issue
    });
  });

  describe('getNodeImplementationsForPackage', () => {
    it('returns node implementations for a package', () => {
      const impls = getNodeImplementationsForPackage(model, 'test_pkg');
      expect(impls).toHaveLength(1);
      expect(impls[0].executable).toBe('test_node');
    });

    it('returns empty array for non-existent package', () => {
      const impls = getNodeImplementationsForPackage(model, 'non_existent');
      expect(impls).toHaveLength(0);
    });
  });

  describe('getIssuesForPackage', () => {
    it('returns issues scoped to a package', () => {
      const pkg = model.workspaces[0].packages[0];
      const issues = getIssuesForPackage(model, pkg);
      expect(issues).toHaveLength(1);
      expect(issues[0].id).toBe('issue_1');
    });
  });

  describe('findPackageById', () => {
    it('finds a package by ID in the first workspace', () => {
      const pkg = findPackageById(model, 'pkg_1');
      expect(pkg).toBeDefined();
      expect(pkg?.name).toBe('test_pkg');
    });

    it('returns undefined for non-existent package ID', () => {
      const pkg = findPackageById(model, 'non_existent');
      expect(pkg).toBeUndefined();
    });

    it('returns undefined when no workspaces exist', () => {
      model.workspaces = [];
      const pkg = findPackageById(model, 'pkg_1');
      expect(pkg).toBeUndefined();
    });
  });
});
