# HAROS2 Viewer — Frontend Design Document

**Version**: 1.0  
**Status**: Implementation Guide  
**Audience**: Frontend developer implementing the HAROS2 visualisation tool

---

## Table of Contents

1. [Overview](#1-overview)
2. [Tech Stack](#2-tech-stack)
3. [Project Structure](#3-project-structure)
4. [TypeScript Type System](#4-typescript-type-system)
5. [State Management](#5-state-management)
6. [Client-Side Resolver](#6-client-side-resolver)
7. [View Specifications](#7-view-specifications)
   - 7.1 [App Shell](#71-app-shell)
   - 7.2 [Codebase View](#72-codebase-view)
   - 7.3 [Configurations View](#73-configurations-view)
   - 7.4 [Issues View](#74-issues-view)
8. [Shared Components](#8-shared-components)
9. [Styling System](#9-styling-system)
10. [Implementation Roadmap](#10-implementation-roadmap)
11. [Testing Strategy](#11-testing-strategy)

---

## 1. Overview

The HAROS2 Viewer is a single-page application for visualising and exploring extracted ROS 2 system models. It operates as an **interactive report**: the user loads a JSON file containing a complete HAROS2 metamodel export (all layers 0–6), and the application provides several views for exploring it.

The tool is intentionally self-contained. No backend is required for any of the functionality described in this document. A JSON file and a browser are sufficient.

### Core user workflows

1. **Load a model** — drag-and-drop or open a JSON export from `haros2`.
2. **Explore the codebase** — browse packages, drill into launch files and node implementations.
3. **Build a configuration** — select launch files, fill in arguments, compute the runtime graph.
4. **Inspect a computed graph** — see which nodes run, which topics are active, how they connect.
5. **Compare two configurations** — see what changes between, e.g., simulation and production.
6. **Review issues** — filter and triage global and configuration-scoped issues.

### Design principles

- **Precision over decoration.** Dense, technical, information-rich UI. Think VS Code or a profiler, not a marketing site.
- **Dark theme by default.** Established in the prototype; maintained throughout.
- **Inspect in place.** Detail panels, popovers, and modals rather than navigation to new pages.
- **Progressive disclosure.** Overview first; drill down on demand.

---

## 2. Tech Stack

### Core dependencies

```bash
npm create vite@latest haros2-viewer -- --template react-ts
cd haros2-viewer
npm install
```

### Additional packages to install

```bash
# Routing
npm install react-router-dom

# State management
npm install zustand

# Computation graph
npm install @xyflow/react

# Graph layout (for computed graph auto-layout)
npm install elkjs web-worker

# Tables
npm install @tanstack/react-table

# Property-based testing
npm install --save-dev fast-check

# Component testing
npm install --save-dev @testing-library/react @testing-library/user-event
npm install --save-dev @testing-library/jest-dom

# E2E testing
npm install --save-dev @playwright/test
npx playwright install chromium

# Component development (optional but recommended)
npm install --save-dev @storybook/react-vite
npx storybook init
```

### What is not in this stack

- **TanStack Query** — not needed without a backend. If a backend is added later, install it then.
- **Tailwind CSS** — the prototype's CSS variables system is retained and extended. Tailwind would require rewriting the existing design system.
- **CodeMirror 6** — deferred to a later phase (source snippet viewer). Not in the initial roadmap.

---

## 3. Project Structure

```
src/
├── types/                    # TypeScript interfaces for all metamodel layers
│   ├── common.ts             # SourceRef, ElementProvenance, QoSProfile, Duration, etc.
│   ├── layer0.ts             # Workspace, Package, File
│   ├── layer1.ts             # NodeImplementation and all Declaration types
│   ├── layer2.ts             # LaunchDescription, LaunchAction (discriminated union), LaunchSubstitution
│   ├── layer3.ts             # ExecutionConfiguration, ExecutionCommand
│   ├── layer4.ts             # Node, Publication, Subscription, Timer, Parameter
│   ├── layer5.ts             # Topic, Service, Action, RatePropagation
│   ├── layer6.ts             # Issue, Metric, VerificationResult
│   └── model.ts              # Top-level Model type (all layers combined)
│
├── store/                    # Zustand state stores
│   ├── modelStore.ts         # Loaded JSON model (read-only after load)
│   ├── configurationStore.ts # Active/draft/resolved configurations
│   └── uiStore.ts            # Navigation state, selected items, modals
│
├── resolver/                 # Client-side resolver (pure functions, heavily tested)
│   ├── irEvaluator.ts        # Evaluates IR expressions given a context
│   ├── launchInterpreter.ts  # Walks launch sequences, resolves substitutions
│   ├── nodeInstantiator.ts   # Instantiates Layer 4 entities from NodeImplementations
│   ├── topicDeriver.ts       # Derives Layer 5 topics from publications/subscriptions
│   ├── conflictDetector.ts   # Detects name conflicts, duplicate nodes
│   └── configurationResolver.ts  # Orchestrates the above into a full resolution
│
├── views/
│   ├── Codebase/
│   │   ├── index.tsx                  # Top-level Codebase view (manages drill-down state)
│   │   ├── WorkspaceLevel.tsx         # Package list / entry point
│   │   ├── PackageDetail.tsx          # Package-level view (launch files + node impls)
│   │   ├── LaunchTreeView.tsx         # Launch tree (ported from prototype)
│   │   └── NodeImplView.tsx           # Node implementation accordion
│   │
│   ├── Configurations/
│   │   ├── index.tsx                  # Top-level Configurations view
│   │   ├── CommandSidebar.tsx         # Collapsible left sidebar: execution command list
│   │   ├── ComputedGraph.tsx          # React Flow canvas
│   │   ├── CompareBar.tsx             # Base/Compare dropdowns
│   │   ├── DiffLegend.tsx             # Color legend for diff mode
│   │   └── IssuesSummaryPanel.tsx     # Collapsible bottom panel: config-scoped issues
│   │
│   └── Issues/
│       ├── index.tsx                  # Top-level Issues view
│       ├── IssuesTable.tsx            # TanStack Table implementation
│       └── IssueDetailPopover.tsx     # Popover for expanded issue details
│
├── components/               # Shared, reusable components
│   ├── layout/
│   │   ├── Topbar.tsx
│   │   ├── TabBar.tsx
│   │   ├── Breadcrumb.tsx
│   │   └── Modal.tsx
│   │
│   ├── launch-tree/          # Launch tree components (used in both Codebase and future views)
│   │   ├── TreeNode.tsx
│   │   ├── ActionChip.tsx
│   │   ├── ConditionBadge.tsx
│   │   ├── SubstitutionValue.tsx
│   │   └── DetailPanel.tsx
│   │
│   ├── graph/                # React Flow custom node/edge components
│   │   ├── RosNodeComponent.tsx
│   │   ├── TopicNodeComponent.tsx
│   │   └── CommunicationEdge.tsx
│   │
│   ├── ConfidenceDot.tsx
│   ├── SeverityTag.tsx
│   ├── EntityChip.tsx
│   └── ModelLoader.tsx       # Drag-and-drop / file open component
│
├── hooks/
│   ├── useModel.ts           # Convenience hook for reading from modelStore
│   ├── useResolved.ts        # Gets (or triggers) resolution for a given config ID
│   └── useDiff.ts            # Computes diff between two resolved configs
│
├── utils/
│   ├── irRenderer.ts         # Renders IRExpression arrays as readable strings
│   ├── substRenderer.ts      # Renders LaunchSubstitution as readable strings
│   └── nameUtils.ts          # ROS namespace helpers (join, qualify, etc.)
│
├── styles/
│   ├── variables.css         # All CSS custom properties (design tokens)
│   ├── reset.css
│   └── global.css
│
├── App.tsx                   # Router setup, top-level layout
└── main.tsx
```

### Routing

Use `react-router-dom` with three top-level routes:

```tsx
// App.tsx
<Routes>
  <Route path="/" element={<Navigate to="/codebase" />} />
  <Route path="/codebase/*" element={<CodebaseView />} />
  <Route path="/configurations" element={<ConfigurationsView />} />
  <Route path="/issues" element={<IssuesView />} />
</Routes>
```

Sub-navigation within the Codebase view (drill-down levels) is managed by component state, not URL routes. This keeps URLs simple while preserving the drill-down behaviour.

---

## 4. TypeScript Type System

Define these types before writing any components. They are directly derived from the metamodel specification documents.

### `types/common.ts`

```typescript
export interface SourceRef {
  file_path: string;
  line_start: number;
  line_end?: number;
  column_start?: number;
  column_end?: number;
  note?: string;
}

export type ExtractionMethod =
  | 'static_analysis'
  | 'runtime_discovery'
  | 'annotation'
  | 'composition'
  | 'heuristic';

export interface ElementProvenance {
  extraction_method: ExtractionMethod;
  confidence: number; // 0.0–1.0
  source_location?: SourceRef;
  additional_locations?: SourceRef[];
  extractor_version?: string;
  extraction_timestamp?: string;
  extraction_context?: Record<string, unknown>;
  notes?: string;
}

export interface QoSProfile {
  history: 'keep_last' | 'keep_all';
  depth?: number;
  reliability: 'reliable' | 'best_effort';
  durability: 'transient_local' | 'volatile';
  deadline?: Duration;
  lifespan?: Duration;
  liveliness?: 'automatic' | 'manual_by_topic' | 'manual_by_node';
  liveliness_lease_duration?: Duration;
}

// Exactly one of seconds or nanoseconds must be set
export type Duration =
  | { seconds: number; nanoseconds?: never }
  | { nanoseconds: number; seconds?: never };

export interface ElementRef {
  type: string;
  id: string;
  role?: string;
}

// IR expressions are nested arrays of primitives
// e.g. ["eq", ["launch_arg_get", "use_camera"], "true"]
export type IRExpression = string | number | boolean | IRExpression[];
```

### `types/layer1.ts` (key types)

```typescript
import type { ElementProvenance, QoSProfile, IRExpression, SourceRef } from './common';

export type NodeType = 'standard' | 'lifecycle' | 'component';
export type Language  = 'cpp' | 'python';

export interface CallbackInfo {
  type: 'timer' | 'subscription' | 'service' | 'action_execute'
      | 'lifecycle_transition' | 'parameter_event' | 'custom';
  function_name?: string;
  source_location?: SourceRef;
}

export interface PublisherDeclaration {
  id: string;
  topic_name: string;
  message_type: string;
  qos_profile: QoSProfile;
  creation_conditions: IRExpression[];
  callback_info?: CallbackInfo;
  provenance: ElementProvenance;
}

// SubscriptionDeclaration, ServiceServerDeclaration, ServiceClientDeclaration,
// ActionServerDeclaration, ActionClientDeclaration follow the same pattern.
// Define them all in this file.

export interface TimerDeclaration {
  id: string;
  period: Duration;
  callback_info: CallbackInfo;
  creation_conditions: IRExpression[];
  autostart?: boolean;
  oneshot?: boolean;
  provenance: ElementProvenance;
}

export interface ParameterDeclaration {
  id: string;
  name: string;
  type: 'int' | 'double' | 'string' | 'bool'
      | 'int_array' | 'double_array' | 'string_array' | 'bool_array';
  default_value?: unknown;
  description?: string;
  read_only?: boolean;
  provenance: ElementProvenance;
}

export interface NodeImplementation {
  id: string;
  package: string;
  executable: string;
  node_name?: string;
  node_namespace?: string;
  node_type: NodeType;
  language: Language;
  publishers: PublisherDeclaration[];
  subscriptions: SubscriptionDeclaration[];
  service_servers: ServiceServerDeclaration[];
  service_clients: ServiceClientDeclaration[];
  action_servers: ActionServerDeclaration[];
  action_clients: ActionClientDeclaration[];
  timers: TimerDeclaration[];
  parameters: ParameterDeclaration[];
  provenance: ElementProvenance;
}
```

### `types/layer2.ts` (discriminated union for actions)

```typescript
import type { ElementProvenance, IRExpression } from './common';

// Discriminated union for LaunchSubstitution
export type LaunchSubstitution =
  | { type: 'literal'; value: unknown }
  | { type: 'argument_reference'; argument_name: string; default_value?: unknown }
  | { type: 'environment_variable'; variable_name: string; default_value?: unknown }
  | { type: 'file_path'; package: string; relative_path: string }
  | { type: 'expression'; expression: IRExpression };

export interface Remapping {
  from: string;
  to: LaunchSubstitution;
}

// Base fields shared by all action types
interface LaunchActionBase {
  id: string;
  conditions: IRExpression[];
  provenance: ElementProvenance;
}

export interface DeclareArgumentAction extends LaunchActionBase {
  action_type: 'declare_argument';
  name: string;
  default_value?: LaunchSubstitution;
  description?: string;
  choices?: unknown[];
}

export interface NodeAction extends LaunchActionBase {
  action_type: 'node';
  package: LaunchSubstitution;
  executable: LaunchSubstitution;
  name?: LaunchSubstitution;
  namespace?: LaunchSubstitution;
  parameters?: Record<string, LaunchSubstitution>;
  remappings?: Remapping[];
  ros_arguments?: string[];
}

export interface IncludeAction extends LaunchActionBase {
  action_type: 'include';
  included_launch_id: string;
  argument_mappings?: Record<string, LaunchSubstitution>;
}

export interface GroupAction extends LaunchActionBase {
  action_type: 'group';
  children: string[];
  namespace?: LaunchSubstitution;
  set_parameters?: Record<string, LaunchSubstitution>;
}

export interface PushNamespaceAction extends LaunchActionBase {
  action_type: 'push_namespace';
  namespace: LaunchSubstitution;
  children: string[];
}

export interface SetParameterAction extends LaunchActionBase {
  action_type: 'set_parameter';
  name: string;
  value: LaunchSubstitution;
  target_scope?: 'local' | 'global';
}

// The discriminated union — TypeScript can narrow this by action_type
export type LaunchAction =
  | DeclareArgumentAction
  | NodeAction
  | IncludeAction
  | GroupAction
  | PushNamespaceAction
  | SetParameterAction;

export interface LaunchDescription {
  id: string;
  launch_file_id: string;
  format: 'python' | 'xml' | 'yaml';
  actions: Record<string, LaunchAction>;
  launch_sequence: string[];
  provenance: ElementProvenance;
}
```

### `types/layer3.ts`

```typescript
export type ExecutionCommand =
  | { type: 'launch'; launch_file: string; arguments?: Record<string, string> }
  | { type: 'run'; package: string; executable: string;
      arguments?: Record<string, string>; parameters?: Record<string, unknown> };

export interface ExecutionConfiguration {
  id: string;
  name: string;
  description?: string;
  global_parameter_values?: Record<string, unknown>;
  execution_commands: ExecutionCommand[];
}
```

### `types/model.ts`

```typescript
import type { Workspace } from './layer0';
import type { NodeImplementation } from './layer1';
import type { LaunchDescription } from './layer2';
import type { ExecutionConfiguration } from './layer3';
import type { Node, Publication, Subscription, Timer, Parameter } from './layer4';
import type { Topic } from './layer5';
import type { Issue, Metric, VerificationResult } from './layer6';

export interface Model {
  metamodel_version: string;
  project_name: string;
  extraction_timestamp: string;
  layers: {
    layer0: { workspaces: Workspace[] };
    layer1: { node_implementations: NodeImplementation[] };
    layer2: { launch_descriptions: LaunchDescription[] };
    layer3: {
      execution_configurations: ExecutionConfiguration[];
    };
    layer4: {
      nodes: Node[];
      publications: Publication[];
      subscriptions: Subscription[];
      timers: Timer[];
      parameters: Parameter[];
    };
    layer5: { topics: Topic[] };
    layer6: {
      issues: Issue[];
      metrics: Metric[];
      verification_results: VerificationResult[];
    };
  };
}
```

---

## 5. State Management

Three Zustand stores with clearly separated concerns.

### `store/modelStore.ts`

The loaded model. Treated as immutable after loading.

```typescript
import { create } from 'zustand';
import type { Model } from '../types/model';

interface ModelState {
  model: Model | null;
  loadModel: (raw: unknown) => void;
  clearModel: () => void;
}

export const useModelStore = create<ModelState>((set) => ({
  model: null,

  loadModel: (raw) => {
    // Validate the JSON structure here before storing.
    // At minimum, check metamodel_version and required layer keys.
    // Throw a descriptive error if validation fails.
    const model = raw as Model; // Replace with actual validation
    set({ model });
  },

  clearModel: () => set({ model: null }),
}));
```

### `store/configurationStore.ts`

Manages which configurations are active, drafts being built, and cached resolutions.

```typescript
import { create } from 'zustand';
import type { ExecutionConfiguration, ExecutionCommand } from '../types/layer3';
import type { ResolutionOutput } from '../resolver/configurationResolver';

interface ConfigurationState {
  // Which pre-existing config is currently displayed in the graph
  activeConfigId: string | null;
  // Second config for comparison mode (null = not comparing)
  compareConfigId: string | null;
  setActiveConfig: (id: string | null) => void;
  setCompareConfig: (id: string | null) => void;

  // Configuration currently being interactively built
  draftConfig: ExecutionConfiguration | null;
  startDraft: (name: string) => void;
  addCommandToDraft: (cmd: ExecutionCommand) => void;
  removeCommandFromDraft: (index: number) => void;
  updateDraftCommandArgs: (index: number, args: Record<string, string>) => void;
  saveDraft: () => void;      // Moves draft to userConfigs
  discardDraft: () => void;

  // User-built configs (persisted to localStorage)
  userConfigs: ExecutionConfiguration[];

  // Cached resolution results keyed by config ID
  // Populated lazily when a config is first viewed or computed
  resolvedConfigs: Record<string, ResolutionOutput>;
  storeResolution: (configId: string, result: ResolutionOutput) => void;
}
```

**Important**: `userConfigs` should be persisted to `localStorage` using Zustand's `persist` middleware. This way, interactively-built configurations survive page reloads.

```typescript
import { persist } from 'zustand/middleware';

export const useConfigurationStore = create<ConfigurationState>()(
  persist(
    (set, get) => ({
      // ... implementation
    }),
    {
      name: 'haros2-user-configs',
      partialize: (state) => ({ userConfigs: state.userConfigs }),
    }
  )
);
```

### `store/uiStore.ts`

Navigation and ephemeral UI state. Never persisted.

```typescript
import { create } from 'zustand';

export type CodebaseLevel =
  | { type: 'workspace' }
  | { type: 'package'; packageId: string }
  | { type: 'launch'; packageId: string; launchDescId: string }
  | { type: 'nodeImpl'; packageId: string; nodeImplId: string };

export type ActiveModal =
  | { type: 'add-to-config'; launchDescId: string }
  | { type: 'package-deps'; packageId: string }
  | { type: 'command-args'; commandIndex: number }
  | null;

interface IssueFilters {
  scope: 'all' | 'global' | string; // string = configId
  severity: 'all' | 'critical' | 'error' | 'warning' | 'info';
  category: 'all' | string;
}

interface UIState {
  // Codebase drill-down
  codebaseLevel: CodebaseLevel;
  navigateCodebase: (level: CodebaseLevel) => void;

  // Modals
  activeModal: ActiveModal;
  openModal: (modal: ActiveModal) => void;
  closeModal: () => void;

  // Issues filters
  issueFilters: IssueFilters;
  setIssueFilters: (filters: Partial<IssueFilters>) => void;
}
```

---

## 6. Client-Side Resolver

The resolver is a pipeline of pure functions. Each step takes immutable input and returns a new output — no side effects, no mutation. This makes the resolver straightforward to test thoroughly.

### 6.1 IR Evaluator (`resolver/irEvaluator.ts`)

```typescript
export interface EvaluationContext {
  argumentValues: Record<string, string>;
  parameterValues: Record<string, unknown>;
  selectedFeatures: Set<string>;
  loopVariables: Record<string, unknown>;
}

/**
 * Evaluates an IR expression to a value.
 * Returns null if the expression cannot be evaluated (e.g., ["unknown"]).
 */
export function evaluateIR(
  expr: IRExpression,
  ctx: EvaluationContext
): unknown {
  if (!Array.isArray(expr)) return expr; // literal scalar

  const [op, ...args] = expr;

  switch (op) {
    case 'eq':  return evaluateIR(args[0], ctx) === evaluateIR(args[1], ctx);
    case 'neq': return evaluateIR(args[0], ctx) !== evaluateIR(args[1], ctx);
    case 'and': return args.every(a => evaluateIR(a, ctx) === true);
    case 'or':  return args.some(a => evaluateIR(a, ctx) === true);
    case 'not': return evaluateIR(args[0], ctx) === false;

    case 'launch_arg_get': {
      const name = args[0] as string;
      return name in ctx.argumentValues ? ctx.argumentValues[name] : null;
    }
    case 'param_get': {
      const name = args[0] as string;
      return name in ctx.parameterValues ? ctx.parameterValues[name] : null;
    }
    case 'feature_selected': {
      return ctx.selectedFeatures.has(args[0] as string);
    }
    case 'var_get': {
      const name = args[0] as string;
      return name in ctx.loopVariables ? ctx.loopVariables[name] : null;
    }
    case 'unknown':
      return null;

    default:
      console.warn(`Unknown IR operator: ${op}`);
      return null;
  }
}

/**
 * Evaluates a list of conditions; all must be true for the guarded entity to exist.
 * Returns null if any condition cannot be evaluated (result is indeterminate).
 */
export function evaluateConditions(
  conditions: IRExpression[],
  ctx: EvaluationContext
): boolean | null {
  if (conditions.length === 0) return true;
  const results = conditions.map(c => evaluateIR(c, ctx));
  if (results.some(r => r === false)) return false;
  if (results.some(r => r === null)) return null; // indeterminate
  return true;
}
```

### 6.2 Launch Substitution Resolver

```typescript
/**
 * Resolves a LaunchSubstitution to a concrete value given a context.
 * Returns null if the substitution cannot be resolved statically.
 */
export function resolveSubstitution(
  subst: LaunchSubstitution,
  ctx: EvaluationContext
): unknown {
  switch (subst.type) {
    case 'literal':
      return subst.value;
    case 'argument_reference':
      return ctx.argumentValues[subst.argument_name] ?? subst.default_value ?? null;
    case 'environment_variable':
      // Cannot resolve env vars client-side; return default if available
      return subst.default_value ?? null;
    case 'file_path':
      return `${subst.package}/${subst.relative_path}`;
    case 'expression':
      return evaluateIR(subst.expression, ctx);
  }
}
```

### 6.3 Launch Interpreter (`resolver/launchInterpreter.ts`)

The interpreter walks a `LaunchDescription`'s `launch_sequence`, maintaining a scope context (namespace stack, accumulated parameters), and emits `InterpretedNodeAction` records for each `NodeAction` whose conditions evaluated to true.

```typescript
export interface ScopeContext {
  namespaceStack: string[];    // joined to get current namespace prefix
  parameters: Record<string, unknown>;
  argumentValues: Record<string, string>;
}

export interface InterpretedNodeAction {
  sourceActionId: string;
  resolvedPackage: string;
  resolvedExecutable: string;
  resolvedName: string | null;
  resolvedNamespace: string;  // fully qualified
  resolvedParameters: Record<string, unknown>;
  remappings: Array<{ from: string; to: string }>;
  launchDescriptionId: string;
  confidence: number;
}

export function interpretLaunchDescription(
  launchDescId: string,
  allDescriptions: Map<string, LaunchDescription>,
  initialScope: ScopeContext
): InterpretedNodeAction[] {
  const ld = allDescriptions.get(launchDescId);
  if (!ld) return [];

  const evalCtx: EvaluationContext = {
    argumentValues: initialScope.argumentValues,
    parameterValues: initialScope.parameters,
    selectedFeatures: new Set(),
    loopVariables: {},
  };

  return walkSequence(ld.launch_sequence, ld.actions, initialScope, evalCtx, allDescriptions, launchDescId);
}

function walkSequence(
  sequence: string[],
  actions: Record<string, LaunchAction>,
  scope: ScopeContext,
  evalCtx: EvaluationContext,
  allDescriptions: Map<string, LaunchDescription>,
  sourceDescId: string
): InterpretedNodeAction[] {
  const results: InterpretedNodeAction[] = [];

  for (const actionId of sequence) {
    const action = actions[actionId];
    if (!action) continue;

    // Check conditions before processing
    const condResult = evaluateConditions(action.conditions, evalCtx);
    if (condResult === false) continue; // Condition false: skip
    // condResult === null means indeterminate; we include with lower confidence

    const confidencePenalty = condResult === null ? 0.2 : 0;
    const actionConfidence = (action.provenance.confidence ?? 1.0) - confidencePenalty;

    switch (action.action_type) {
      case 'declare_argument': {
        // If no value provided, use the default
        if (!(action.name in scope.argumentValues) && action.default_value !== undefined) {
          const def = resolveSubstitution(action.default_value, evalCtx);
          scope = {
            ...scope,
            argumentValues: { ...scope.argumentValues, [action.name]: String(def ?? '') },
          };
          evalCtx = { ...evalCtx, argumentValues: scope.argumentValues };
        }
        break;
      }

      case 'set_parameter': {
        const val = resolveSubstitution(action.value, evalCtx);
        scope = {
          ...scope,
          parameters: { ...scope.parameters, [action.name]: val },
        };
        evalCtx = { ...evalCtx, parameterValues: scope.parameters };
        break;
      }

      case 'push_namespace': {
        const ns = resolveSubstitution(action.namespace, evalCtx) as string;
        const childScope = { ...scope, namespaceStack: [...scope.namespaceStack, ns] };
        const childEvalCtx = { ...evalCtx, parameterValues: childScope.parameters };
        const childResults = walkSequence(
          action.children, actions, childScope, childEvalCtx, allDescriptions, sourceDescId
        );
        results.push(...childResults.map(r => ({ ...r, confidence: r.confidence - confidencePenalty })));
        break;
      }

      case 'group': {
        const ns = action.namespace ? resolveSubstitution(action.namespace, evalCtx) as string : null;
        const extraParams = action.set_parameters
          ? Object.fromEntries(
              Object.entries(action.set_parameters).map(([k, v]) => [k, resolveSubstitution(v, evalCtx)])
            )
          : {};
        const childScope: ScopeContext = {
          ...scope,
          namespaceStack: ns ? [...scope.namespaceStack, ns] : scope.namespaceStack,
          parameters: { ...scope.parameters, ...extraParams },
        };
        const childEvalCtx = { ...evalCtx, parameterValues: childScope.parameters };
        const childResults = walkSequence(
          action.children, actions, childScope, childEvalCtx, allDescriptions, sourceDescId
        );
        results.push(...childResults.map(r => ({ ...r, confidence: r.confidence - confidencePenalty })));
        break;
      }

      case 'include': {
        const mappedArgs: Record<string, string> = {};
        if (action.argument_mappings) {
          for (const [key, subst] of Object.entries(action.argument_mappings)) {
            const val = resolveSubstitution(subst, evalCtx);
            if (val !== null) mappedArgs[key] = String(val);
          }
        }
        const childScope: ScopeContext = {
          ...scope,
          argumentValues: mappedArgs,
        };
        const childResults = interpretLaunchDescription(
          action.included_launch_id, allDescriptions, childScope
        );
        results.push(...childResults.map(r => ({ ...r, confidence: r.confidence - confidencePenalty })));
        break;
      }

      case 'node': {
        const pkg  = resolveSubstitution(action.package, evalCtx) as string | null;
        const exec = resolveSubstitution(action.executable, evalCtx) as string | null;
        if (!pkg || !exec) break; // Cannot resolve package/executable; skip

        const name = action.name ? resolveSubstitution(action.name, evalCtx) as string : exec;
        const nsRaw = action.namespace ? resolveSubstitution(action.namespace, evalCtx) as string : '';
        const namespace = qualifyNamespace(scope.namespaceStack, nsRaw);

        const nodeParams: Record<string, unknown> = { ...scope.parameters };
        if (action.parameters) {
          for (const [k, v] of Object.entries(action.parameters)) {
            nodeParams[k] = resolveSubstitution(v, evalCtx);
          }
        }

        const remappings = (action.remappings ?? []).map(r => ({
          from: r.from,
          to: String(resolveSubstitution(r.to, evalCtx) ?? r.from),
        }));

        results.push({
          sourceActionId: action.id,
          resolvedPackage: pkg,
          resolvedExecutable: exec,
          resolvedName: name ?? null,
          resolvedNamespace: namespace,
          resolvedParameters: nodeParams,
          remappings,
          launchDescriptionId: sourceDescId,
          confidence: actionConfidence,
        });
        break;
      }
    }
  }

  return results;
}

function qualifyNamespace(stack: string[], local: string): string {
  const base = stack.join('/').replace(/\/+/g, '/');
  if (!local) return base || '/';
  if (local.startsWith('/')) return local; // absolute
  return `${base}/${local}`.replace(/\/+/g, '/');
}
```

### 6.4 Configuration Resolver (`resolver/configurationResolver.ts`)

Orchestrates the full resolution pipeline given an `ExecutionConfiguration` and a `Model`.

```typescript
export interface ResolutionOutput {
  configurationId: string;
  nodes: ResolvedNode[];
  publications: ResolvedPublication[];
  subscriptions: ResolvedSubscription[];
  topics: ResolvedTopic[];
  resolutionIssues: ResolutionIssue[]; // name conflicts, missing impls, etc.
}

export function resolveConfiguration(
  config: ExecutionConfiguration,
  model: Model
): ResolutionOutput {
  const allDescriptions = new Map(
    model.layers.layer2.launch_descriptions.map(ld => [ld.id, ld])
  );
  const allNodeImpls = new Map(
    model.layers.layer1.node_implementations.map(ni => [
      `${ni.package}/${ni.executable}`, ni
    ])
  );

  // Step 1: Interpret each execution command
  const interpretedNodes: InterpretedNodeAction[] = [];
  for (const cmd of config.execution_commands) {
    if (cmd.type === 'launch') {
      const initialScope: ScopeContext = {
        namespaceStack: [],
        parameters: { ...(config.global_parameter_values ?? {}) },
        argumentValues: { ...(cmd.arguments ?? {}) },
      };
      const nodes = interpretLaunchDescription(cmd.launch_file, allDescriptions, initialScope);
      interpretedNodes.push(...nodes);
    } else if (cmd.type === 'run') {
      // Direct ros2 run: create a single interpreted node
      interpretedNodes.push({
        sourceActionId: `run:${cmd.package}/${cmd.executable}`,
        resolvedPackage: cmd.package,
        resolvedExecutable: cmd.executable,
        resolvedName: null,
        resolvedNamespace: '/',
        resolvedParameters: { ...(config.global_parameter_values ?? {}), ...(cmd.parameters ?? {}) },
        remappings: [],
        launchDescriptionId: `run:${cmd.package}/${cmd.executable}`,
        confidence: 1.0,
      });
    }
  }

  // Step 2: Instantiate nodes + detect conflicts
  const { nodes, resolutionIssues } = instantiateNodes(interpretedNodes, allNodeImpls, config.id);

  // Step 3: Instantiate publications and subscriptions
  const { publications, subscriptions } = instantiateCommunication(nodes, allNodeImpls, config.id);

  // Step 4: Apply remappings to topic names
  applyRemappings(publications, subscriptions, nodes);

  // Step 5: Derive topics
  const topics = deriveTopics(publications, subscriptions, config.id);

  return { configurationId: config.id, nodes, publications, subscriptions, topics, resolutionIssues };
}
```

The remaining steps (`instantiateNodes`, `instantiateCommunication`, `deriveTopics`) follow naturally and are left for implementation. The key invariants to preserve are documented in the testing section.

---

## 7. View Specifications

### 7.1 App Shell

The persistent chrome that wraps all views.

```
┌────────────────────────────────────────────────────────────┐
│  H2  haros2 / model viewer          my_robot · iron · date  │  ← Topbar
├────────────────────────────────────────────────────────────┤
│  Codebase   Configurations [3]   Issues [6 ●]               │  ← TabBar
├────────────────────────────────────────────────────────────┤
│                                                            │
│                    < active view >                         │
│                                                            │
└────────────────────────────────────────────────────────────┘
```

**Topbar** shows: logo/brand, project name and ROS distro from `model.project_name` and `model.layers.layer0.workspaces[0].ros_distro`, extraction timestamp.

**TabBar** shows: three tabs with badge counts. The Issues badge is red when any `critical` issues exist. The Configurations badge shows the count of available configurations (JSON-loaded + user-saved).

**Model loading**: When no model is loaded, all views show a `<ModelLoader>` component in their centre (drag-and-drop target or file input). Once a model is loaded, it becomes unavailable until the user explicitly clears it.

---

### 7.2 Codebase View

Manages a drill-down navigation within the component. No URL changes.

#### Level 0 — Workspace

```
┌─────────────────────────────────────────────────────────┐
│ Workspace: my_robot_system                    [Dep graph]│  ← header
├─────────────────────────────────────────────────────────┤
│ ┌─────────────────────┐  ┌─────────────────────┐        │
│ │ sensor_pkg  v2.1.0  │  │ nav2_pkg    v1.3.0  │        │
│ │ ament_cmake         │  │ ament_cmake         │        │
│ │ 3 nodes · 2 launches│  │ 2 nodes · 1 launch  │        │
│ │ 2 issues ●          │  │                     │        │
│ └─────────────────────┘  └─────────────────────┘        │
└─────────────────────────────────────────────────────────┘
```

- Package cards show: name, version, build type, counts of node implementations and launch descriptions, issue count badge (issues from Layer 6 whose `location.file_path` is within this package's path).
- "Dep graph" button opens a modal with a simple force-directed graph of package dependencies using React Flow (compact, not the main graph).
- Clicking a package card navigates to Level 1.

#### Level 1 — Package Detail

```
┌─────────────────────────────────────────────────────────┐
│ Workspace > sensor_pkg                                   │  ← Breadcrumb
├───────────────────────┬─────────────────────────────────┤
│ Launch files (2)      │ Node implementations (3)        │
│ ─────────────────     │ ─────────────────────────       │
│ sensors.launch.py  → │ CameraNode (camera_node)     → │
│ simulation.launch. → │ LidarNode (lidar_node)       → │
│                       │ ImuNode (imu_node)           → │
├───────────────────────┴─────────────────────────────────┤
│ Package issues (2)                                       │
│  ● CRITICAL  type mismatch on /sensors/imu              │
│  ⚠ WARNING   orphan publisher in controller.cpp         │
└─────────────────────────────────────────────────────────┘
```

- Two columns side-by-side. Clicking a launch file navigates to Level 2a. Clicking a node implementation navigates to Level 2b.
- Package issues are a filtered view of the global Issues data, scoped to this package. They link to the Issues view (filtering to that package) when clicked.

#### Level 2a — Launch Tree

```
┌─────────────────────────────────────────────────────────┐
│ Workspace > sensor_pkg > sensors.launch.py               │  ← Breadcrumb
│                                               [+ Add to config] │
├─────────────────────────────────────────────────────────┤
│  (launch tree — identical to prototype)                  │
│                                                          │
│  ARG  use_sensors = "true"                               │
│  NS   /sensors  ▼                                        │
│    N  sensor_pkg/lidar_node as lidar_driver  [conf ●]    │
│  N    nav2_pkg/controller_server {ctrl_name} [if ...]    │
│                                                          │
├─────────────────────────────────────────────────────────┤
│                              [ Detail panel for selection] │
└─────────────────────────────────────────────────────────┘
```

This level reuses the launch tree components from the prototype. The only addition is the **"+ Add to config"** button in the header, which opens the `add-to-config` modal.

**"Add to config" modal:**

```
┌─────────────────────────────────────────────┐
│  Add to configuration                    [x] │
├─────────────────────────────────────────────┤
│  Launch file: launch/sensors.launch.py      │
│                                             │
│  Arguments                                  │
│  ─────────────────────────────              │
│  use_sensors    [true      ▼]  (default)    │
│  lidar_freq     [__________]               │
│                                             │
│  Add to:  [New configuration ▼]             │
│           Name: [________________]          │
│                                             │
│  [Cancel]              [Add command]        │
└─────────────────────────────────────────────┘
```

- Arguments list is populated from `DeclareArgumentAction` entries in the launch sequence.
- Default values are pre-filled.
- Arguments with `choices` render as dropdowns; others as text inputs.
- "Add to" dropdown lists all existing configs + "New configuration" option.
- On confirm: dispatches `addCommandToDraft` on `configurationStore`.

#### Level 2b — Node Implementation

```
┌─────────────────────────────────────────────────────────┐
│ Workspace > sensor_pkg > CameraNode                      │  ← Breadcrumb
├─────────────────────────────────────────────────────────┤
│ CameraNode  ·  sensor_pkg/camera_node  ·  C++  ·  standard │
├─────────────────────────────────────────────────────────┤
│ ▼ Publishers (1)                                         │
│   image_raw  sensor_msgs/msg/Image  best_effort  ●      │
│   [if param(use_camera) == true]                         │
│   src/camera_node.cpp:45                                 │
│                                                          │
│ ▼ Timers (1)                                             │
│   publish_image  33ms  ●                                 │
│   src/camera_node.cpp:38                                 │
│                                                          │
│ ▼ Parameters (2)                                         │
│   frame_rate  int  default: 30  [1, 120]                │
│   resolution  string  default: "720p"                    │
│                                                          │
│ ▶ Subscribers (0)   ▶ Service clients (1)               │
└─────────────────────────────────────────────────────────┘
```

- Accordion sections: Publishers, Subscribers, Timers, Parameters, Service Servers, Service Clients, Action Servers, Action Clients.
- Sections with zero entries are collapsed by default.
- Each declaration row shows: primary identifier (topic name, service name, etc.), type, key QoS/period info, confidence dot, conditions (if any) as `if <rendered IR>`, and source location link.
- Source location renders as `file:line` — clicking copies to clipboard.

---

### 7.3 Configurations View

```
┌──────────────────────────────────────────────────────────┐
│  Base: [config_production ▼]    vs   [— none — ▼]        │  ← CompareBar
├────────────────┬─────────────────────────────────────────┤
│ [≡ Commands]   │                                         │
│ ─────────────  │         React Flow Canvas               │
│ launch         │                                         │
│ sensors.py  ✓  │   ┌──────────────┐                     │
│  use_cam=true  │   │ /sensors     │                     │
│                │   │  camera_driver│──→ ○ /cam/image    │
│ launch         │   │  lidar_driver │                     │
│ nav.py      ✓  │   └──────────────┘                     │
│  use_nav=true  │                                         │
│                │   ┌──────────────┐                     │
│ [+ Add command]│   │ /navigation  │                     │
│ [Compute]      │   │  controller  │←── ○ /cam/image     │
│                │   └──────────────┘                     │
│ ─────────────  │                                         │
│ Confidence:    │                                         │
│ ● high ● med   ├─────────────────────────────────────────┤
│                │ ▼ Issues (3)  [critical: 1, warning: 2] │
└────────────────┴─────────────────────────────────────────┘
```

#### Command Sidebar (collapsible, left)

- Shows all `ExecutionCommand` entries in the active configuration.
- Each command shows: type (`launch` / `run`), the launch file or package/executable, and the provided arguments.
- Clicking a command opens a popover to edit arguments (same form as the "add to config" modal).
- "Compute" button triggers the client-side resolver for the draft config and calls `storeResolution`.
- Sidebar can be collapsed to an icon strip to give the graph more room.

**Important**: For configurations loaded from JSON (Layer 3), if a pre-resolved Layer 4/5 is already present in the model for that config ID, it is displayed immediately without recomputation. The "Compute" button only appears for draft/user-built configurations or when the user explicitly wants to re-resolve.

#### CompareBar

```tsx
// Two dropdowns
<select value={activeConfigId} onChange={...}>
  {allConfigs.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
</select>
<span>vs</span>
<select value={compareConfigId} onChange={...}>
  <option value="">— none —</option>
  {allConfigs.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
</select>
```

`allConfigs` = configs from `model.layers.layer3.execution_configurations` + `userConfigs` from `configurationStore`.

When `compareConfigId` is set, the graph switches to diff mode.

#### React Flow Graph

**Custom node types:**

`RosNodeComponent` — represents a `Node` (Layer 4):
- Shows: canonical name (large), package/executable (small, monospace), namespace badge
- Click: opens a popover with full node details (parameters, source, confidence)
- In diff mode: green/red/amber border depending on diff status

`TopicNodeComponent` — represents a `Topic` (Layer 5):
- Smaller pill shape
- Shows: topic name, message type
- Color indicates QoS reliability (reliable = blue, best_effort = amber)

`CommunicationEdge` — represents a publication or subscription:
- Directed arrow from publisher to topic, topic to subscriber
- Hover: shows QoS details in a tooltip

**Layout:**

Use `elkjs` with a hierarchical layout. Configure it to group nodes by namespace using ELK's compound node support:

```typescript
const elkOptions = {
  'elk.algorithm': 'layered',
  'elk.direction': 'RIGHT',
  'elk.layered.spacing.nodeNodeBetweenLayers': '80',
  'elk.spacing.nodeNode': '40',
};
```

Each namespace becomes a parent node (group) in the ELK graph. ELK respects the grouping when laying out, keeping namespaced nodes together visually.

**Diff mode:**

When `compareConfigId` is set, compute a diff using `useDiff`:

```typescript
// hooks/useDiff.ts
export interface DiffStatus {
  status: 'added' | 'removed' | 'changed' | 'unchanged';
  changedFields?: string[]; // e.g. ['parameters.frame_rate', 'qos.reliability']
}

// Returns a Map<entityCanonicalName, DiffStatus>
export function useDiff(
  baseId: string | null,
  compareId: string | null
): Map<string, DiffStatus>
```

Pass the diff map to React Flow nodes as data; nodes apply their border colour from it.

Show a `DiffLegend` component above the graph:
```
● Added (3)  ● Removed (1)  ● Changed (2)  ● Unchanged (8)
```

#### Issues Summary Panel (collapsible, bottom)

A condensed version of the Issues view, filtered to `execution_configuration_id === activeConfigId`. Shows issue count by severity, expands to a mini table. "View all" links to the Issues tab with the scope pre-filtered.

---

### 7.4 Issues View

A full-width filterable table.

```
┌──────────────────────────────────────────────────────────────┐
│  Scope: [All ▼]   Severity: [All ▼]   Category: [All ▼]     │  ← FilterBar
├──────────────────────────────────────────────────────────────┤
│  6 issues  ·  1 critical  ·  2 errors  ·  2 warnings  ·  1 info │  ← SummaryBar
├────────┬──────────────┬──────────────────────────────────────┤
│ Sev    │ Category     │ Description                     [...]│
├────────┼──────────────┼──────────────────────────────────────┤
│ CRIT   │ communication│ Type mismatch on /sensors/imu ...   ▶│
│ ERROR  │ communication│ QoS incompatibility: best_effort ... ▶│
│ ERROR  │ architecture │ Service cycle: controller→planner.. ▶│
│ WARN   │ architecture │ Orphan publisher on /debug/state .. ▶│
│ WARN   │ timing       │ Timer 33ms may not satisfy 50Hz ... ▶│
│ INFO   │ std_compliance│ Node name 'camera_Driver' uses ... ▶│
└────────┴──────────────┴──────────────────────────────────────┘
```

**TanStack Table configuration:**

Columns: Severity, Category, Scope (config ID or "global"), Description, Location, Tool.

Filters:
- `scope`: "All" / "Global" / one entry per unique `execution_configuration_id` in the issues list
- `severity`: "All" / "Critical" / "Error" / "Warning" / "Info"
- `category`: "All" / each unique category present

All three filters are combined with AND logic. The `ScopeFilter` dropdown order: All → Global → (config names alphabetically).

**Row expansion:**

Clicking the `▶` on a row expands an inline detail section (not a separate page):
- Full description
- Affected entities (as `EntityChip` components)
- Metadata (rendered as key-value pairs)
- Analysis tool + timestamp

This avoids navigation while still surfacing all detail.

---

## 8. Shared Components

### `<ModelLoader />`

Shown when no model is loaded. Accepts drag-and-drop or file input. Validates JSON structure and calls `modelStore.loadModel`. Shows a user-friendly error message if validation fails (e.g., "missing layer3 key" rather than a raw exception).

### `<IRRenderer expr={expr} />`

Renders an `IRExpression` as a human-readable string. Uses the same logic as `utils/irRenderer.ts` but as a React component that can apply syntax colouring spans.

| IR | Rendered |
|----|---------|
| `["eq", ["launch_arg_get", "use_camera"], "true"]` | `arg(use_camera) == "true"` |
| `["and", [...], [...]]` | `... && ...` |
| `["feature_selected", "debug"]` | `feature(debug)` |
| `["unknown"]` | `‹unknown›` (dimmed) |

### `<SubstitutionValue subst={subst} />`

Renders a `LaunchSubstitution` inline. Literals render as plain text; non-literals (argument references, env vars) render with a coloured badge so they're visually distinct from resolved values.

### `<ConfidenceDot confidence={number} />`

Small coloured dot: green ≥ 0.85, amber ≥ 0.60, red < 0.60. Shows a tooltip with the percentage on hover.

### `<SeverityTag severity={Severity} />`

Coloured pill for `critical` / `error` / `warning` / `info` / `style`.

### `<EntityChip ref={ElementRef} />`

Renders `type:id` in monospace. At this stage, clicking copies the ID to the clipboard (full cross-view navigation is a future enhancement).

### `<Breadcrumb />`

Reads `uiStore.codebaseLevel` and renders clickable breadcrumb items. Clicking any item navigates to that level by calling `uiStore.navigateCodebase`.

### `<Modal isOpen onClose title children />`

A simple accessible modal wrapper. Used for the "Add to config" modal, the package dependency graph, and command argument editing. Handles focus trap and Escape key.

---

## 9. Styling System

The prototype's CSS variable system is retained and extended. All design tokens live in `styles/variables.css`. Components import a CSS Module file (`.module.css`) that references these variables.

```css
/* styles/variables.css — extend as needed */
:root {
  /* Backgrounds */
  --bg0: #0e1117;   /* Page background */
  --bg1: #161b24;   /* Surface (cards, panels) */
  --bg2: #1e2535;   /* Hover state */
  --bg3: #252d3d;   /* Elevated surface */

  /* Borders */
  --border:    #2a3347;
  --border-hi: #3d4f6b;

  /* Text */
  --text0: #e4e9f2;  /* Primary */
  --text1: #9baabb;  /* Secondary */
  --text2: #5f7490;  /* Tertiary / labels */

  /* Accent */
  --accent:    #4f9cf0;
  --accent-bg: rgba(79, 156, 240, 0.10);

  /* Action type colours */
  --color-node:    #7ab8f5;  --bg-node:    rgba(79,156,240,0.12);
  --color-include: #6dd9a0;  --bg-include: rgba(72,187,120,0.12);
  --color-group:   #f6ad55;  --bg-group:   rgba(246,173,85,0.12);
  --color-ns:      #c4b5fd;  --bg-ns:      rgba(167,139,250,0.12);
  --color-arg:     #94a3b8;  --bg-arg:     rgba(148,163,184,0.10);
  --color-param:   #f472b6;  --bg-param:   rgba(244,114,182,0.10);

  /* Severity colours */
  --critical: #f87171;  --critical-bg: rgba(248,113,113,0.10);
  --error:    #fb923c;  --error-bg:    rgba(251,146,60,0.10);
  --warn:     #fbbf24;  --warn-bg:     rgba(251,191,36,0.10);
  --info:     #60a5fa;  --info-bg:     rgba(96,165,250,0.10);

  /* Diff colours */
  --diff-added:   #34d399;  --diff-added-bg:   rgba(52,211,153,0.10);
  --diff-removed: #f87171;  --diff-removed-bg: rgba(248,113,113,0.10);
  --diff-changed: #fbbf24;  --diff-changed-bg: rgba(251,191,36,0.10);

  /* Typography */
  --font-sans: 'Inter', system-ui, -apple-system, sans-serif;
  --font-mono: 'JetBrains Mono', 'Fira Code', 'Cascadia Code', monospace;

  /* Geometry */
  --radius-sm: 3px;
  --radius-md: 6px;
  --radius-lg: 10px;
}
```

Each component has its own `ComponentName.module.css`. Never use inline `style={{}}` for anything that belongs in the design system.

---

## 10. Implementation Roadmap

Phases are ordered by dependency. Complete each phase and merge to `main` before starting the next. Each phase ends with a set of acceptance criteria that can be verified manually without running tests.

---

### Phase 0 — Foundation (estimated: 1 week)

**Goal**: A working skeleton with routing, type system, stores, and model loading. No functionality beyond loading a JSON file and seeing the tab bar.

**Deliverables**:
- All TypeScript types defined in `src/types/`
- Three Zustand stores scaffolded (interfaces complete, implementations minimal)
- React Router set up with three routes
- `ModelLoader` component: drag-and-drop, file input, JSON validation with user-facing errors
- Topbar showing project name/distro once model is loaded
- TabBar with correct badge counts derived from loaded model
- `variables.css` with full design token set
- Vitest configured and running (zero tests, but the runner works)

**Acceptance criteria**:
- [ ] Dragging the example JSON onto the app loads it and shows project name in topbar
- [ ] Badge on Issues tab shows the correct issue count
- [ ] Navigating between tabs changes the active tab indicator
- [ ] Dragging an invalid JSON shows an error message (not a crash)

---

### Phase 1 — Issues View (estimated: 1 week)

**Goal**: A fully functional Issues view. Depends only on loaded model data; no resolver needed.

**Deliverables**:
- `IssuesTable` with TanStack Table: severity, category, scope, description, location, tool columns
- Scope / severity / category filter dropdowns
- Summary bar with counts per severity
- Row expansion showing affected entities and metadata
- `SeverityTag`, `EntityChip`, `SeverityDot` shared components
- Global issues (null `execution_configuration_id`) correctly labelled as "global" in scope column

**Acceptance criteria**:
- [ ] All issues from the JSON are displayed
- [ ] Filtering by "Global" scope shows only issues with no config ID
- [ ] Filtering by "Critical" shows only critical issues
- [ ] Combining scope + severity filters works correctly (AND logic)
- [ ] Expanding a row shows affected entities and metadata
- [ ] Issue count badge on tab reflects filter state... wait, no: the badge always shows total count

---

### Phase 2 — Codebase View, Levels 0 and 1 (estimated: 1.5 weeks)

**Goal**: Package list and package detail. Drill-down with breadcrumbs. No launch tree yet.

**Deliverables**:
- `WorkspaceLevel`: package cards with counts derived from model
- `PackageDetail`: two-column layout, launch file list, node impl list
- Package-scoped issues section in `PackageDetail`
- `Breadcrumb` component
- `uiStore.codebaseLevel` and `navigateCodebase` implemented
- Package dependency graph modal (basic, using React Flow with minimal config — no ELK yet)

**Acceptance criteria**:
- [ ] Package cards show correct node/launch counts
- [ ] Clicking a package card shows its detail view
- [ ] Breadcrumb shows correct path and clicking items navigates up
- [ ] Package issues list shows only issues from that package's files
- [ ] "Dep graph" button opens a modal with packages and dependency arrows

---

### Phase 3 — Codebase View, Launch Tree (estimated: 1 week)

**Goal**: Port the prototype launch tree into the React component structure. Reuse `components/launch-tree/` throughout.

**Deliverables**:
- `TreeNode`, `ActionChip`, `ConditionBadge`, `SubstitutionValue`, `DetailPanel` components
- `LaunchTreeView` using these components
- `IRRenderer` utility + component
- Codebase Level 2a working: click a launch file → see its tree
- Detail panel shows correct data per action type

**Acceptance criteria**:
- [ ] All action types render with correct chip labels and colours
- [ ] Conditions render as readable text (not raw JSON)
- [ ] Argument reference substitutions render as `{arg_name}` badges
- [ ] Collapsing/expanding `group` and `push_namespace` nodes works
- [ ] Clicking a tree node shows its detail panel with all relevant fields
- [ ] Confidence dot colours are correct (green/amber/red thresholds)

---

### Phase 4 — Codebase View, Node Implementation (estimated: 1 week)

**Goal**: Level 2b — node implementation accordion.

**Deliverables**:
- `NodeImplView` accordion layout
- Sections for all declaration types (publishers, subscribers, timers, parameters, service servers/clients, action servers/clients)
- Empty sections collapsed by default
- Source location copy-to-clipboard
- Codebase Level 2b working from package detail

**Acceptance criteria**:
- [ ] All publisher declarations shown with topic, type, QoS, conditions
- [ ] Empty sections are collapsed; non-empty are expanded
- [ ] Conditions render correctly (same IR renderer as launch tree)
- [ ] Clicking source location copies `file:line` to clipboard
- [ ] Confidence dot present on each declaration

---

### Phase 5 — Client-Side Resolver (estimated: 2 weeks)

**Goal**: The core algorithmic piece. Implement the full resolver pipeline with comprehensive tests. **No UI work in this phase.**

**Deliverables**:
- `resolver/irEvaluator.ts` — fully implemented
- `resolver/launchInterpreter.ts` — fully implemented
- `resolver/nodeInstantiator.ts` — looks up NodeImplementation, instantiates publications/subscriptions
- `resolver/topicDeriver.ts` — derives topics from publications/subscriptions
- `resolver/conflictDetector.ts` — detects duplicate canonical node names
- `resolver/configurationResolver.ts` — orchestrates the pipeline
- `hooks/useResolved.ts` — triggers resolution and caches result in store
- `hooks/useDiff.ts` — computes diff between two ResolutionOutputs
- Unit tests (see testing section — this phase has the most tests)

**Acceptance criteria**:
- [ ] Given the example model, resolving `config_production` produces the expected set of nodes
- [ ] A `NodeAction` with `conditions: [["eq", ["launch_arg_get", "use_camera"], "true"]]` is excluded when `use_camera="false"` is provided
- [ ] An `IncludeAction` correctly propagates argument mappings into the included description
- [ ] A `GroupAction` with a namespace correctly qualifies child node namespaces
- [ ] Running the same launch file twice produces duplicate canonical names in `resolutionIssues`
- [ ] `useDiff` correctly identifies nodes present in A but not B as `removed`

---

### Phase 6 — Configurations View (estimated: 2.5 weeks)

**Goal**: The computed graph and configuration management UI.

**Deliverables**:
- `CommandSidebar` (collapsible)
- `ComputedGraph` with React Flow + ELK layout
- `RosNodeComponent`, `TopicNodeComponent`, `CommunicationEdge` custom types
- `CompareBar` with two dropdowns
- Diff mode (`useDiff` wired into graph)
- `DiffLegend`
- `IssuesSummaryPanel` (bottom, collapsible)
- Pre-resolved configurations from JSON displayed without computation
- "Compute" button for draft/user configs

**Acceptance criteria**:
- [ ] Loading the example model and selecting `config_production` shows the graph immediately (no compute needed)
- [ ] Nodes are grouped by namespace visually
- [ ] Topic nodes connect publishers to subscribers with directed arrows
- [ ] Hovering a communication edge shows QoS details
- [ ] Selecting a second config in the compare dropdown switches to diff mode
- [ ] Added nodes have green borders; removed nodes have red borders
- [ ] The issues summary panel shows issues scoped to the selected config

---

### Phase 7 — "Add to Configuration" Flow (estimated: 1 week)

**Goal**: Full interactive configuration building from the Codebase view.

**Deliverables**:
- "Add to config" button on `LaunchTreeView`
- `Modal` component (accessible, focus trap, Escape closes)
- Add-to-config modal form with arguments derived from `DeclareArgumentAction` entries
- `configurationStore` draft management fully wired
- New configurations computed and appearing in `CompareBar` dropdowns
- `localStorage` persistence for user configs

**Acceptance criteria**:
- [ ] Clicking "+ Add to config" on a launch file opens the modal
- [ ] Declared arguments appear with defaults pre-filled
- [ ] Arguments with `choices` render as `<select>` elements
- [ ] Confirming adds the command to the draft; the command appears in the sidebar
- [ ] After clicking "Compute", the graph shows the resolved result
- [ ] Reloading the page retains user-built configurations (localStorage)

---

### Phase 8 — Polish (estimated: 1 week)

**Goal**: Edge cases, empty states, error boundaries, performance.

**Deliverables**:
- Error boundaries around each major view
- Empty states for: no model loaded, no configurations, no issues, empty package
- Performance: `React.memo` on expensive components (`TreeNode`, `RosNodeComponent`); virtualised rows in the Issues table for large models
- Keyboard navigation: Tab through tree nodes, Enter to expand/select, Escape to close detail panel
- E2E tests (see testing section)

---

## 11. Testing Strategy

### Philosophy

Tests should verify *behaviour*, not implementation. The question is always: "does this code do the right thing?" not "does it do it this way?". For UI components, this means testing what a user would see and interact with, not internal state or CSS classes.

The test pyramid for this project:

```
         ┌────────────────┐
         │  E2E (few)     │  Playwright — full user journeys
         ├────────────────┤
         │ Integration    │  React Testing Library — complete views
         │ (some)         │
         ├────────────────┤
         │ Component      │  React Testing Library — individual components
         │ (moderate)     │
         ├────────────────┤
         │ Unit tests     │  Vitest — pure functions, especially the resolver
         │ (many)         │
         ├────────────────┤
         │ Property-based │  fast-check — algebraic invariants on resolver
         │ (focused)      │
         └────────────────┘
```

### Setup

**`vite.config.ts`** — Vitest configuration:
```typescript
export default defineConfig({
  plugins: [react()],
  test: {
    environment: 'jsdom',
    globals: true,
    setupFiles: ['./src/test/setup.ts'],
  },
});
```

**`src/test/setup.ts`:**
```typescript
import '@testing-library/jest-dom';
```

**`playwright.config.ts`:**
```typescript
export default defineConfig({
  testDir: './e2e',
  use: {
    baseURL: 'http://localhost:5173',
  },
  webServer: {
    command: 'npm run dev',
    url: 'http://localhost:5173',
    reuseExistingServer: !process.env.CI,
  },
});
```

### Unit Tests — Resolver (`src/resolver/__tests__/`)

The resolver is the most critical code to test. It is pure functions taking plain objects, which makes it easy. Write tests before or alongside implementation (not after).

**`irEvaluator.test.ts`:**
```typescript
import { describe, it, expect } from 'vitest';
import { evaluateIR, evaluateConditions } from '../irEvaluator';

const baseCtx = {
  argumentValues: {},
  parameterValues: {},
  selectedFeatures: new Set<string>(),
  loopVariables: {},
};

describe('evaluateIR', () => {
  it('returns literal scalars unchanged', () => {
    expect(evaluateIR('hello', baseCtx)).toBe('hello');
    expect(evaluateIR(42, baseCtx)).toBe(42);
    expect(evaluateIR(true, baseCtx)).toBe(true);
  });

  it('evaluates eq with matching values', () => {
    const ctx = { ...baseCtx, argumentValues: { mode: 'advanced' } };
    expect(evaluateIR(['eq', ['launch_arg_get', 'mode'], 'advanced'], ctx)).toBe(true);
    expect(evaluateIR(['eq', ['launch_arg_get', 'mode'], 'basic'], ctx)).toBe(false);
  });

  it('returns null for unknown operator', () => {
    expect(evaluateIR(['unknown'], baseCtx)).toBeNull();
  });

  it('short-circuits and: false && null === false', () => {
    // One operand is false, the other is unknown (null)
    const expr: IRExpression = ['and', false, ['unknown']];
    expect(evaluateIR(expr, baseCtx)).toBe(false);
  });

  it('evaluates feature_selected', () => {
    const ctx = { ...baseCtx, selectedFeatures: new Set(['navigation']) };
    expect(evaluateIR(['feature_selected', 'navigation'], ctx)).toBe(true);
    expect(evaluateIR(['feature_selected', 'sensors'], ctx)).toBe(false);
  });
});

describe('evaluateConditions', () => {
  it('returns true for empty conditions list', () => {
    expect(evaluateConditions([], baseCtx)).toBe(true);
  });

  it('returns null if any condition is indeterminate', () => {
    const conditions: IRExpression[] = [true, ['unknown']];
    expect(evaluateConditions(conditions, baseCtx)).toBeNull();
  });
});
```

### Property-Based Tests — IR Evaluator

Property-based testing verifies algebraic laws that should hold for all inputs. `fast-check` generates random test cases automatically.

```typescript
import fc from 'fast-check';
import { evaluateIR } from '../irEvaluator';

// Arbitrary: generates a random EvaluationContext
const arbContext = fc.record({
  argumentValues: fc.dictionary(fc.string(), fc.string()),
  parameterValues: fc.dictionary(fc.string(), fc.oneof(fc.string(), fc.integer(), fc.boolean())),
  selectedFeatures: fc.array(fc.string()).map(a => new Set(a)),
  loopVariables: fc.constant({}),
});

describe('IR evaluator properties', () => {
  it('not(not(x)) === x for boolean literals', () => {
    fc.assert(fc.property(fc.boolean(), arbContext, (b, ctx) => {
      expect(evaluateIR(['not', ['not', b]], ctx)).toBe(b);
    }));
  });

  it('and(x, false) === false regardless of x', () => {
    fc.assert(fc.property(fc.anything(), arbContext, (x, ctx) => {
      // x can be anything — the false operand should dominate
      const result = evaluateIR(['and', x as IRExpression, false], ctx);
      expect(result).toBe(false);
    }));
  });

  it('or(x, true) === true regardless of x', () => {
    fc.assert(fc.property(fc.anything(), arbContext, (x, ctx) => {
      const result = evaluateIR(['or', x as IRExpression, true], ctx);
      expect(result).toBe(true);
    }));
  });

  it('eq is symmetric: eq(a,b) === eq(b,a)', () => {
    fc.assert(fc.property(fc.string(), fc.string(), arbContext, (a, b, ctx) => {
      const ab = evaluateIR(['eq', a, b], ctx);
      const ba = evaluateIR(['eq', b, a], ctx);
      expect(ab).toBe(ba);
    }));
  });
});
```

**Properties to test on the resolver:**
- `resolveConfiguration` with an empty `execution_commands` list always returns empty `nodes` and `topics`
- Every node in the output has a corresponding `NodeImplementation` in the model (or appears in `resolutionIssues`)
- Every publication and subscription has a `node_id` that exists in the output `nodes`
- `useDiff(A, A)` returns all entries as `unchanged`
- `diff(A, B)` with `added` nodes = inverse of `diff(B, A)` with `removed` nodes

### Component Tests — React Testing Library

These tests render components into a virtual DOM and simulate user interactions.

**Key principle**: Query elements by their accessible role or visible text, not by CSS class or DOM structure. This makes tests resilient to refactoring.

```typescript
// LaunchTreeView.test.tsx
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { LaunchTreeView } from '../views/Codebase/LaunchTreeView';
import { mockLaunchDescription } from '../test/fixtures';

describe('LaunchTreeView', () => {
  it('renders all top-level actions', () => {
    render(<LaunchTreeView launchDescription={mockLaunchDescription} />);
    // Query by the text content visible to the user, not by id or class
    expect(screen.getByText('sensor_pkg/camera_node')).toBeInTheDocument();
    expect(screen.getByText('use_camera')).toBeInTheDocument();
  });

  it('collapses and expands group nodes', async () => {
    const user = userEvent.setup();
    render(<LaunchTreeView launchDescription={mockLaunchDescriptionWithGroup} />);

    const groupRow = screen.getByText('group ns:/debug').closest('[role="treeitem"]');
    const childText = 'debug_tools/monitor';

    // Child should be visible initially (expanded by default)
    expect(screen.getByText(childText)).toBeVisible();

    // Click the toggle to collapse
    await user.click(within(groupRow!).getByRole('button', { name: /toggle/i }));
    expect(screen.queryByText(childText)).not.toBeVisible();
  });

  it('shows detail panel when an action is selected', async () => {
    const user = userEvent.setup();
    render(<LaunchTreeView launchDescription={mockLaunchDescription} />);

    await user.click(screen.getByText('sensor_pkg/camera_node'));

    // Detail panel should now show properties
    expect(screen.getByText('package')).toBeInTheDocument();
    expect(screen.getByText('sensor_pkg')).toBeInTheDocument();
  });
});
```

**Test fixtures**: Create a `src/test/fixtures/` directory with small, focused JSON objects representing each entity type. Keep fixtures minimal — only the fields needed for the test being written. A shared `factories.ts` with builder functions (`buildNodeAction({ name: 'my_node' })`) reduces boilerplate.

```typescript
// src/test/factories.ts
import type { NodeAction } from '../types/layer2';

export function buildNodeAction(overrides: Partial<NodeAction> = {}): NodeAction {
  return {
    id: 'la:test:00000000#0',
    action_type: 'node',
    package: { type: 'literal', value: 'test_pkg' },
    executable: { type: 'literal', value: 'test_node' },
    conditions: [],
    provenance: { extraction_method: 'static_analysis', confidence: 1.0 },
    ...overrides,
  };
}
```

**Component tests to prioritise** (in order):
1. `IRRenderer` — does it render every operator correctly?
2. `LaunchTreeView` — expand/collapse, selection, detail panel
3. `IssuesTable` — filtering, row expansion
4. `NodeImplView` — correct sections shown, empty sections collapsed
5. `CompareBar` — dropdown changes update store

### Integration Tests

Test complete views with a real (fixture) model loaded into the store. These catch bugs that component tests miss because they test the wiring between components and stores.

```typescript
// views/Issues/__tests__/IssuesView.test.tsx
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { IssuesView } from '../index';
import { useModelStore } from '../../../store/modelStore';
import { mockModel } from '../../../test/fixtures/model';

// Wrap in a helper that pre-loads the store
function renderWithModel() {
  useModelStore.getState().loadModel(mockModel);
  return render(<IssuesView />);
}

describe('IssuesView', () => {
  it('shows all issues by default', () => {
    renderWithModel();
    expect(screen.getAllByRole('row').length - 1).toBe(mockModel.layers.layer6.issues.length);
  });

  it('filters to global issues only', async () => {
    const user = userEvent.setup();
    renderWithModel();

    await user.selectOptions(screen.getByRole('combobox', { name: /scope/i }), 'global');
    
    const globalCount = mockModel.layers.layer6.issues.filter(i => !i.execution_configuration_id).length;
    expect(screen.getAllByRole('row').length - 1).toBe(globalCount);
  });
});
```

### E2E Tests — Playwright

E2E tests run against the real application in a real browser. Use a fixture JSON file (a minimal but realistic model) served as a static file.

```typescript
// e2e/model-loading.spec.ts
import { test, expect } from '@playwright/test';
import path from 'path';

test('loads a model and shows project name', async ({ page }) => {
  await page.goto('/');

  // Upload the fixture model
  const fileInput = page.locator('input[type="file"]');
  await fileInput.setInputFiles(path.join(__dirname, 'fixtures/minimal_model.json'));

  // Project name should appear in topbar
  await expect(page.getByText('my_robot_system')).toBeVisible();
});

test('navigates to issues and filters by severity', async ({ page }) => {
  await page.goto('/');
  await loadFixtureModel(page); // helper

  await page.getByRole('tab', { name: /issues/i }).click();
  
  // Should show all issues
  const rows = page.getByRole('row');
  const initialCount = await rows.count();
  expect(initialCount).toBeGreaterThan(1);

  // Filter to critical only
  await page.getByRole('combobox', { name: /severity/i }).selectOption('critical');
  
  const filteredCount = await rows.count();
  expect(filteredCount).toBeLessThan(initialCount);
  
  // Every visible severity tag should be "CRITICAL"
  const tags = page.locator('[data-testid="severity-tag"]');
  for (const tag of await tags.all()) {
    await expect(tag).toHaveText('CRITICAL');
  }
});

test('drills into a package from the codebase view', async ({ page }) => {
  await page.goto('/codebase');
  await loadFixtureModel(page);

  await page.getByText('sensor_pkg').click();
  
  // Should now be at package level
  await expect(page.getByText('Workspace')).toBeVisible(); // breadcrumb
  await expect(page.getByText('sensors.launch.py')).toBeVisible();
});
```

**E2E tests to write** (in order of priority):
1. Model loading (success and failure)
2. Issues tab — filtering
3. Codebase drill-down navigation
4. Breadcrumb navigation (going back up)
5. "Add to config" modal flow
6. Configuration compare mode

### What Not to Test

- CSS visual appearance (pixel-perfect testing is brittle and expensive)
- Internal Zustand store state directly (test the behaviour it produces, not the store values)
- Third-party library behaviour (React Flow layout, TanStack Table sort logic)
- Whether a `console.warn` was called

### Running Tests

```bash
# Unit + component tests (fast, run on every save)
npm run test

# With coverage
npm run test -- --coverage

# E2E tests (requires dev server running)
npm run test:e2e

# E2E tests with UI (useful for debugging)
npm run test:e2e -- --ui
```

Add to `package.json`:
```json
{
  "scripts": {
    "test": "vitest",
    "test:e2e": "playwright test",
    "test:e2e:ui": "playwright test --ui"
  }
}
```

---

*End of document.*
