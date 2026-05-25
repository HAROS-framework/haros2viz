# HAROS2Viz Codebase Summary

## Repository Overview

`haros2viz` is a React + TypeScript SPA built with Vite. It is designed to load a HAROS2 model JSON file, present a codebase explorer, show issue reports, and eventually support configuration workflows.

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
  - Exports default `App`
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
  - Zustand store for ephemeral UI state
  - Manages navigation level, active modal, issue filters, selected launch action
  - Exports `useUIStore`
  - Key types:
    - `CodebaseLevel` (`workspace`, `package`, `launch`, `nodeImpl`)
    - `ActiveModal` (`add-to-config`, `package-deps`, `command-args`, or `null`)
    - `IssueFilters`
- `configurationStore.ts`
  - Present but not yet inspected in detail; likely holds configuration state for the future Configurations view

### `src/types`

- `model.ts`
  - Top-level `Model` interface for HAROS2 data
  - Combines these sections:
    - `workspaces`
    - `node_implementations`
    - `launch_descriptions`
    - `execution_configurations`
    - `runtime` nodes/publications/subscriptions/timers/parameters/topics
    - `issues`, `metrics`, `verification_results`
- Layered schema modules:
  - `layer0.ts`, `layer1.ts`, `layer2.ts`, `layer3.ts`, `layer4.ts`, `layer5.ts`, `layer6.ts`
  - `common.ts`
  - These types describe workspaces, launch descriptions, node implementations, runtime entities, topics, and issues

### `src/resolver`

This folder contains the algorithmic model-resolution logic.

- `types.ts`
  - Resolver-specific types such as `EvaluationContext`, `ScopeContext`, `InterpretedNodeAction`, `ResolutionIssue`, and `ResolverOutput`
- `configurationResolver.ts`
  - Likely resolves execution configuration details from the model
- `conflictDetector.ts`
  - Likely detects naming and remapping conflicts during resolution
- `irEvaluator.ts`
  - Likely evaluates intermediate representations and expressions in launch descriptions
- `launchInterpreter.ts`
  - Likely interprets launch description actions into resolved runtime entities
- `nodeInstantiator.ts`
  - Likely instantiates node definitions from resolved launch actions
- `topicDeriver.ts`
  - Likely derives topic connections from runtime pub/sub definitions

### `src/components`

This folder contains reusable UI components.

#### Root UI components

- `ModelLoader.tsx`
  - Drag-and-drop and file input UI for loading HAROS2 JSON models
  - Uses `useLoadModel()` to load parsed JSON into `modelStore`
- `TopBar.tsx`
  - Shows project name, ROS distro, and extraction timestamp when model is loaded
  - Always visible at top of app
- `TabBar.tsx`
  - Navigation tabs for `Codebase`, `Configurations`, and `Issues`
  - Badge counts shown for execution configurations and issues

#### Component subfolders

- `components/layout/`
  - `Breadcrumb.tsx`
  - `Modal.tsx`
  - `Topbar.tsx`
  - `TabBar.tsx`
- `components/Issues/`
  - `IssueCard.tsx`
  - `IssuesPanel.tsx`
  - `IssuesTable.tsx`
- `components/LaunchTree/`
  - Tree rendering primitives and detail panels for launch actions
  - Includes `TreeNode.tsx`, `TreeRow.tsx`, `ActionDetail.tsx`, and support badges

### `src/views`

- `CodebaseView.tsx`
  - Main codebase explorer view
  - Chooses display based on `codebaseLevel` from `uiStore`
  - Renders:
    - `<WorkspaceLevel />`
    - `<PackageDetail />`
    - `<LaunchTreeView />`
    - `<NodeImplView />`
    - `<PackageDepsModal />` in a modal
- `ConfigurationsView.tsx`
  - Placeholder view for configuration workflows
  - Currently renders a “Not yet implemented” message
- `IssuesView.tsx`
  - Filters, summary, and issue table for loaded model issues
  - Uses `useUIStore()` for filter state and `IssuesTable` for display

### Other `src` folders

- `src/data/`
  - `model.ts`
  - Likely contains fixtures, examples, or model-loading helpers
- `src/utils/`
  - Utility functions such as `formatDuration.ts`, render helpers, and package helpers
- `src/test/`
  - Factories and test setup helpers for the test suite
- `src/styles/`
  - CSS variables and global styling
- `src/components/__tests__/`, `src/hooks/__tests__/`, `src/resolver/__tests__/`
  - Unit and integration tests for UI components, hooks, and resolver logic

## Workflows and Behavior

- The app starts with a model loader and requires a HAROS2 JSON file.
- After loading, the UI switches into a routed SPA with three main workspaces:
  1. `Codebase` — drill down through workspace/package/launch/node implementation views
  2. `Configurations` — planned future view for execution configuration editing
  3. `Issues` — issue filtering and reporting UI
- `uiStore` tracks navigation state, active modals, filters, and selection state.
- `modelStore` validates and retains a loaded model as an immutable app-level object.
- `resolver/*` implements the domain logic that interprets launch descriptions, resolves substitutions, and detects configuration issues.

## Notes for an External Agent

- The app is a client-side React viewer with no backend server in the repository.
- `src/types` defines the HAROS2 model schema, and `src/resolver` performs interpretation/resolution work.
- The current production-ready features are model loading, codebase exploration, and issue browsing.
- The `Configurations` tab is a placeholder and appears to be a future milestone.

## Recommended Starting Points

- `src/App.tsx` for app routing and main UI flow
- `src/components/ModelLoader.tsx` for how models are loaded
- `src/store/modelStore.ts` for model validation and storage
- `src/store/uiStore.ts` for navigation and UI state
- `src/views/CodebaseView.tsx` for main codebase presentation logic
- `src/resolver/types.ts` for the domain model used by the resolver
