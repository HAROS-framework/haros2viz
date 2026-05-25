# HAROS2Viz Codebase Summary

## Repository Overview

`haros2viz` is a React + TypeScript SPA built with Vite. It loads a HAROS2 model JSON file, offers codebase exploration and issue reporting, and includes a working Configurations graph view for execution configurations.

### Key top-level files

- `package.json`
  - Defines scripts: `dev`, `build`, `lint`, `preview`, `test`, `test:ui`, `test:coverage`, `test:e2e`, `test:e2e:ui`
  - Dependencies include React 19, React Router, Zustand, `@tanstack/react-table`, `elkjs`, and `@xyflow/react`
  - Dev dependencies include Vite, TypeScript 6, ESLint, Vitest, Playwright, and React testing libraries
- `vite.config.ts`
  - Vite app configuration
- `tsconfig.json`, `tsconfig.app.json`, `tsconfig.node.json`
  - TypeScript configuration for the application and Node tooling
- `index.html`
  - Primary HTML entrypoint for the app
- `README.md`
  - Repository documentation and usage guidance
- `docs/` and `public/`
  - Static assets and deployment artifacts
- `playwright.config.ts`
  - End-to-end test configuration

## Application Entry Points

- `src/main.tsx`
  - Bootstraps React and renders `<App />` into the DOM root
- `src/App.tsx`
  - Application shell with React Router
  - Uses `useModel()` to determine whether to show the model loader or the routed views
  - Routes:
    - `/codebase/*` → `<CodebaseView />`
    - `/configurations` → `<ConfigurationsView />`
    - `/issues` → `<IssuesView />`

## Source Structure (`src/`)

### `src/hooks`

- `useModel.ts`
  - Convenience hooks for `modelStore`
  - Exports:
    - `useModel()` → returns currently loaded model
    - `useLoadModel()` → returns function to load a model
    - `useClearModel()` → returns function to clear the loaded model
- `useResolved.ts`
  - Provides `useResolved(configId)` to select the current configuration graph state
  - Provides `useComputeConfig()` to resolve a configuration and cache the result
- `useDiff.ts`
  - Computes graph diff state when a base and compare configuration are selected

### `src/store`

- `modelStore.ts`
  - Zustand store for the loaded model
  - Contains model validation logic for HAROS2 JSON objects
  - Exports `useModelStore`
  - Public state/actions:
    - `model: Model | null`
    - `loadModel(raw: unknown)`
    - `clearModel()`
- `uiStore.ts`
  - Zustand store for UI state
  - Manages navigation level, active modal, issue filters, selected launch action, and similar UI controls
  - Exports `useUIStore`
- `configurationStore.ts`
  - Zustand store for configuration-related UI state and cached resolution results
  - Tracks `activeConfigId`, `compareConfigId`, `sidebarCollapsed`, `issuesPanelCollapsed`, `userConfigs`, and `resolvedConfigs`
  - Exposes actions like `setActiveConfig`, `setCompareConfig`, `storeResolution`, `toggleSidebar`, and `toggleIssuesPanel`

### `src/types`

- `model.ts`
  - Top-level `Model` interface for HAROS2 data
  - Combines:
    - `workspaces`
    - `node_implementations`
    - `launch_descriptions`
    - `execution_configurations`
    - `runtime` entities
    - `issues`, `metrics`, and `verification_results`
- Layered schema modules:
  - `layer0.ts`, `layer1.ts`, `layer2.ts`, `layer3.ts`, `layer4.ts`, `layer5.ts`, `layer6.ts`
  - `common.ts`
  - These define workspace, launch, runtime, topic, and issue types
- `types/graph.ts`
  - Defines the unified internal graph model for the Configurations view
  - Includes `GraphNodeData`, `GraphTopicData`, `GraphEdgeData`, and `GraphData`

### `src/resolver`

- `types.ts`
  - Resolver-specific domain types such as `ResolutionOutput`, `ResolutionIssue`, and `DiffStatus`
- `configurationResolver.ts`
  - Resolves execution configurations into runtime-like outputs
- `conflictDetector.ts`
  - Detects conflicts from resolved topology
- `irEvaluator.ts`
  - Evaluates intermediate representations and expressions in launch descriptions
- `launchInterpreter.ts`
  - Interprets launch actions into resolved nodes and execution data
- `nodeInstantiator.ts`
  - Builds runtime node entities from resolved launch actions
- `topicDeriver.ts`
  - Derives topic relationships from publications and subscriptions

### `src/components`

- `ModelLoader.tsx`
  - Drag-and-drop and file input UI for loading HAROS2 JSON models
  - Loads parsed JSON into `modelStore`
- `TopBar.tsx`
  - Displays model metadata, ROS distribution, and extraction details
- `TabBar.tsx`
  - Provides navigation between `Codebase`, `Configurations`, and `Issues`

#### Graph-related components

- `components/graph/`
  - `RosNodeComponent.tsx`
  - `TopicNodeComponent.tsx`
  - `NamespaceGroup.tsx`
  - `CommunicationEdge.tsx`
  - These render the Configurations graph inside React Flow

### `src/views`

- `CodebaseView.tsx`
  - Main codebase explorer view
  - Renders workspace/package/launch/node implementation panels based on `uiStore` state
- `ConfigurationsView.tsx`
  - Fully implemented configuration graph view
  - Renders a compare bar, diff legend, sidebar, graph canvas, and issues panel
- `IssuesView.tsx`
  - Issue filtering and reporting UI for loaded model issues

- `src/views/Configurations/`
  - `CompareBar.tsx`
  - `CommandSidebar.tsx`
  - `ComputedGraph.tsx`
  - `DiffLegend.tsx`
  - `IssuesSummaryPanel.tsx`
  - `EmptyGraphState.tsx`
  - Supporting CSS modules for these components

### `src/utils`

- `graphConverters.ts`
  - Converts runtime or resolver output into unified `GraphData`
- `elkLayout.ts`
  - Computes node/edge positions using ELK for the graph canvas
- Other utilities for formatting and package helpers

### `src/test`

- `factories.ts`
  - Test object builders for model and resolver unit tests
- `setup.ts`
  - Test environment setup
- `__tests__/`
  - Contains unit tests for hooks and resolver functionality

## Workflows and Behavior

- The app starts with a model loader and requires a HAROS2 JSON file.
- After loading, the UI becomes a routed SPA with three main workspaces:
  1. `Codebase` — codebase exploration and drill-down views
  2. `Configurations` — execution configuration graph view with diff support
  3. `Issues` — issue filtering and reporting
- `uiStore` manages navigation and UI state; `modelStore` retains the loaded model.
- `configurationStore` manages active/compare configurations, cached resolution output, collapsible sidebar state, and issue panel state.
- `useResolved` selects whether a config is pre-resolved, cached, or needs computing.
- `useDiff` computes comparison state for nodes and topics between two configs.
- `graphConverters` normalize runtime and resolver output into a single graph representation.
- The graph rendering pipeline is:
  - convert data to `GraphData`
  - compute layout with ELK
  - render nodes/edges via React Flow

## Current Project State

- The Configurations view is implemented with an actual graph workflow.
- Build succeeds cleanly (`npm run build`).
- The `Configurations` graph supports both pre-resolved runtime data and cached resolver output.
- Diff mode is implemented for comparing two configurations.
- Known issue: browser console warnings were addressed by fixing Zustand selector and component update logic.

## Recommended Starting Points

- `src/App.tsx` — main routing and top-level view switching
- `src/views/ConfigurationsView.tsx` — current configuration workflow entrypoint
- `src/types/graph.ts` and `src/utils/graphConverters.ts` — graph data model and conversion logic
- `src/views/Configurations/ComputedGraph.tsx` — graph rendering and layout integration
- `src/store/configurationStore.ts` — configuration state and UI toggles
- `src/resolver/types.ts` — resolver output and domain type definitions
