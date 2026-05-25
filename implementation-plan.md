# Phase 6 Implementation Plan: Configurations View

**Target**: Replace the `ConfigurationsView` placeholder with a fully working computed-graph view.

---

## Mental Model

The Configurations view has one job: given an `ExecutionConfiguration`, show a graph of which ROS nodes are running and how they talk to each other via topics.

Data flows like this:

```
User selects a config
       │
       ▼
Is it pre-resolved?  ──yes──►  Convert model.runtime  ──►  GraphData
       │                         (Layer 4 + 5 data)
       no
       │
       ▼
User clicks "Compute" ──►  Call resolver  ──►  ResolutionOutput  ──►  GraphData
                                                      │
                                               Store in cache
       │
       ▼ (both paths land here)
Run ELK layout on GraphData
       │
       ▼
Feed positioned nodes + edges into React Flow
```

`GraphData` is the **single internal representation** the graph component always receives. Everything upstream produces it; the graph component only knows about `GraphData`.

---

## File Inventory

Files to **create** (all new):

```
src/types/graph.ts
src/utils/graphConverters.ts
src/utils/elkLayout.ts
src/components/graph/RosNodeComponent.tsx
src/components/graph/RosNodeComponent.module.css
src/components/graph/TopicNodeComponent.tsx
src/components/graph/TopicNodeComponent.module.css
src/components/graph/CommunicationEdge.tsx
src/components/graph/CommunicationEdge.module.css
src/components/graph/NamespaceGroup.tsx
src/components/graph/NamespaceGroup.module.css
src/views/Configurations/CompareBar.tsx
src/views/Configurations/CompareBar.module.css
src/views/Configurations/CommandSidebar.tsx
src/views/Configurations/CommandSidebar.module.css
src/views/Configurations/DiffLegend.tsx
src/views/Configurations/DiffLegend.module.css
src/views/Configurations/IssuesSummaryPanel.tsx
src/views/Configurations/IssuesSummaryPanel.module.css
src/views/Configurations/ComputedGraph.tsx
src/views/Configurations/ComputedGraph.module.css
src/views/Configurations/EmptyGraphState.tsx
src/views/Configurations/EmptyGraphState.module.css
```

Files to **modify** (already exist):

```
src/store/configurationStore.ts   — add sidebarCollapsed, issuesPanelCollapsed, setters
src/hooks/useResolved.ts          — implement the hook body
src/hooks/useDiff.ts              — implement the hook body
src/views/ConfigurationsView.tsx  — replace placeholder with real layout
src/views/ConfigurationsView.module.css — create if not present
```

Do **not** touch any other file. In particular, do not edit the resolver files — they are done.

---

## Step 1 — Define `GraphData` types

**File**: `src/types/graph.ts`

This file defines the unified internal representation for the graph. It does not reference Layer 4/5 types directly — conversion happens in `graphConverters.ts`.

```typescript
import type { QoSProfile } from './common';

/** One running ROS node in the graph. */
export interface GraphNodeData {
  /** Fully qualified canonical name, e.g. /sensors/camera_driver */
  id: string;
  /** Display label — last path segment, e.g. camera_driver */
  label: string;
  /** Fully qualified namespace, e.g. /sensors  (always starts with /) */
  namespace: string;
  package: string;
  executable: string;
  /** ID of the NodeImplementation in the model, if known */
  nodeImplId?: string;
  confidence: number;
  parameters: Record<string, unknown>;
  configurationId: string;
  /** Set during diff: undefined means not in diff mode */
  diffStatus?: 'added' | 'removed' | 'changed' | 'unchanged';
}

/** One active ROS topic in the graph. */
export interface GraphTopicData {
  /** Fully qualified topic name, e.g. /sensors/camera/image_raw */
  id: string;
  /** Display label — last path segment */
  label: string;
  messageType: string;
  /** Dominant QoS reliability across all publishers */
  reliability: 'reliable' | 'best_effort';
  configurationId: string;
  diffStatus?: 'added' | 'removed' | 'unchanged';
}

/** One directed publication or subscription edge. */
export interface GraphEdgeData {
  id: string;
  /** Canonical name of the node that publishes or subscribes */
  nodeId: string;
  /** Fully qualified topic name */
  topicId: string;
  direction: 'publish' | 'subscribe';
  qosProfile: QoSProfile;
  configurationId: string;
}

/** Everything the graph component needs to render. */
export interface GraphData {
  nodes: GraphNodeData[];
  topics: GraphTopicData[];
  edges: GraphEdgeData[];
}

/** Result of diffing two GraphData objects. */
export type DiffMap = Map<string, 'added' | 'removed' | 'changed' | 'unchanged'>;
```

---

## Step 2 — Graph converters

**File**: `src/utils/graphConverters.ts`

Two pure functions that produce `GraphData`:
1. From a `ResolutionOutput` (resolver path — user configs + unresolved JSON configs)
2. From `model.runtime` filtered by config ID (pre-resolved JSON path)

Before writing this file, open `src/resolver/types.ts` and check the **exact field names** on `ResolvedNode`, `ResolvedPublication`, `ResolvedSubscription`, and `ResolvedTopic`. Then open `src/types/layer4.ts` and `src/types/layer5.ts` and check the field names on `Node`, `Publication`, `Subscription`, and `Topic`. Write down the field names on a scrap of paper. Use those exact names below — do not guess.

```typescript
import type { GraphData, GraphEdgeData, GraphNodeData, GraphTopicData } from '../types/graph';
import type { Model } from '../types/model';
import type { ResolutionOutput } from '../resolver/types';

// ─── Path A: from pre-resolved model runtime ────────────────────────────────

/**
 * Converts the pre-resolved Layer 4/5 data in model.runtime into GraphData.
 * Call this when the config was loaded from JSON and has pre-computed runtime data.
 */
export function graphDataFromRuntime(model: Model, configId: string): GraphData {
  // NOTE: Replace every field access below (e.g. n.canonical_name) with the
  // actual field name from src/types/layer4.ts. Do not change the output shape.

  const nodes: GraphNodeData[] = model.runtime.nodes
    .filter(n => n.execution_configuration_id === configId)
    .map(n => ({
      id: n.canonical_name,                              // ← verify field name
      label: lastSegment(n.canonical_name),
      namespace: normaliseNamespace(n.namespace),        // ← verify field name
      package: n.package,                                // ← verify field name
      executable: n.executable,                          // ← verify field name
      nodeImplId: n.node_implementation_id ?? undefined, // ← verify field name
      confidence: n.provenance.confidence,
      parameters: (n.parameters as Record<string, unknown>) ?? {},
      configurationId: configId,
    }));

  const topics: GraphTopicData[] = model.runtime.topics
    .filter(t => t.execution_configuration_id === configId)
    .map(t => ({
      id: t.id,                                          // ← verify field name
      label: lastSegment(t.id),
      messageType: t.message_type,                       // ← verify field name
      reliability: t.qos_profile?.reliability ?? 'reliable', // ← verify field name
      configurationId: configId,
    }));

  const nodeIdToCanonical = new Map(
    model.runtime.nodes
      .filter(n => n.execution_configuration_id === configId)
      .map(n => [n.id, n.canonical_name])               // ← verify field names
  );

  const pubEdges: GraphEdgeData[] = model.runtime.publications
    .filter(p => p.execution_configuration_id === configId)
    .map(p => ({
      id: `pub:${p.id}`,
      nodeId: nodeIdToCanonical.get(p.node_id) ?? p.node_id, // ← verify field names
      topicId: p.topic_name,                            // ← verify field name
      direction: 'publish' as const,
      qosProfile: p.qos_profile,                        // ← verify field name
      configurationId: configId,
    }));

  const subEdges: GraphEdgeData[] = model.runtime.subscriptions
    .filter(s => s.execution_configuration_id === configId)
    .map(s => ({
      id: `sub:${s.id}`,
      nodeId: nodeIdToCanonical.get(s.node_id) ?? s.node_id, // ← verify field names
      topicId: s.topic_name,                            // ← verify field name
      direction: 'subscribe' as const,
      qosProfile: s.qos_profile,                        // ← verify field name
      configurationId: configId,
    }));

  return { nodes, topics, edges: [...pubEdges, ...subEdges] };
}

// ─── Path B: from resolver output ───────────────────────────────────────────

/**
 * Converts a ResolutionOutput (from the client-side resolver) into GraphData.
 * Call this for user-built configs or any config without pre-resolved data.
 */
export function graphDataFromResolution(output: ResolutionOutput): GraphData {
  // NOTE: Replace every field access below with the actual field names
  // from src/resolver/types.ts. Do not change the output shape.

  const nodes: GraphNodeData[] = output.nodes.map(n => ({
    id: n.canonicalName,                               // ← verify field name
    label: lastSegment(n.canonicalName),
    namespace: normaliseNamespace(n.namespace),        // ← verify field name
    package: n.package,                                // ← verify field name
    executable: n.executable,                          // ← verify field name
    nodeImplId: n.nodeImplementationId ?? undefined,   // ← verify field name
    confidence: n.confidence,                          // ← verify field name
    parameters: n.parameters ?? {},                    // ← verify field name
    configurationId: output.configurationId,
  }));

  const topics: GraphTopicData[] = output.topics.map(t => ({
    id: t.name,                                        // ← verify field name
    label: lastSegment(t.name),
    messageType: t.messageType,                        // ← verify field name
    reliability: t.reliability ?? 'reliable',          // ← verify field name
    configurationId: output.configurationId,
  }));

  const pubEdges: GraphEdgeData[] = output.publications.map(p => ({
    id: `pub:${p.id}`,
    nodeId: p.nodeCanonicalName,                       // ← verify field name
    topicId: p.topicName,                              // ← verify field name
    direction: 'publish' as const,
    qosProfile: p.qosProfile,                          // ← verify field name
    configurationId: output.configurationId,
  }));

  const subEdges: GraphEdgeData[] = output.subscriptions.map(s => ({
    id: `sub:${s.id}`,
    nodeId: s.nodeCanonicalName,                       // ← verify field name
    topicId: s.topicName,                              // ← verify field name
    direction: 'subscribe' as const,
    qosProfile: s.qosProfile,                          // ← verify field name
    configurationId: output.configurationId,
  }));

  return { nodes, topics, edges: [...pubEdges, ...subEdges] };
}

// ─── Helpers ─────────────────────────────────────────────────────────────────

/** Returns the last non-empty path segment, or the whole string if no slash. */
function lastSegment(path: string): string {
  const parts = path.split('/').filter(Boolean);
  return parts[parts.length - 1] ?? path;
}

/** Ensures namespace always starts with / and has no trailing slash. */
function normaliseNamespace(ns: string | null | undefined): string {
  if (!ns || ns === '/') return '/';
  const clean = ns.startsWith('/') ? ns : `/${ns}`;
  return clean.endsWith('/') ? clean.slice(0, -1) : clean;
}

// ─── Pre-resolution detection ────────────────────────────────────────────────

/**
 * Returns true if model.runtime contains at least one node for the given configId.
 * Use this to decide which path to take.
 */
export function hasPreResolvedData(model: Model, configId: string): boolean {
  return model.runtime.nodes.some(
    n => n.execution_configuration_id === configId  // ← verify field name
  );
}
```

**Important validation step**: After writing this file, write a short throwaway test in the browser console or a scratch file:
```typescript
const gd = graphDataFromRuntime(loadedModel, someConfigId);
console.log(gd.nodes.length, gd.topics.length, gd.edges.length);
// All three should be > 0 if the config has runtime data.
// If you get 0s, a field name is wrong — go back and fix it.
```

---

## Step 3 — ELK layout utility

**File**: `src/utils/elkLayout.ts`

This file converts `GraphData` into positioned React Flow nodes and edges by running ELK.

**Hard constraints (do not deviate):**
- ROS nodes: width 200px, height 64px
- Topic nodes: width 160px, height 36px
- Namespace group nodes: sized by ELK (auto), minimum padding 30px top, 12px other sides
- ELK algorithm: `layered`, direction `RIGHT`
- Child nodes (ROS nodes inside namespace groups) have positions **relative to their parent group** in React Flow — you must subtract the parent's absolute position when setting `position` on the child React Flow node.
- Topic node IDs in ELK are prefixed `topic__` to avoid collisions with node IDs.
- Namespace group IDs in ELK are prefixed `ns__`.
- If `graphData.nodes` is empty, return `{ nodes: [], edges: [] }` immediately without calling ELK.

```typescript
import ELK, { type ElkNode, type ElkExtendedEdge } from 'elkjs/lib/elk.bundled.js';
import type { Node, Edge } from '@xyflow/react';
import type { GraphData, GraphNodeData, GraphTopicData, GraphEdgeData } from '../types/graph';

// Single ELK instance — do NOT create a new one per call.
const elk = new ELK();

const ROS_NODE_W  = 200;
const ROS_NODE_H  = 64;
const TOPIC_NODE_W = 160;
const TOPIC_NODE_H = 36;

const ROOT_LAYOUT_OPTIONS: Record<string, string> = {
  'elk.algorithm': 'layered',
  'elk.direction': 'RIGHT',
  'elk.layered.spacing.nodeNodeBetweenLayers': '80',
  'elk.spacing.nodeNode': '40',
  'elk.hierarchyHandling': 'INCLUDE_CHILDREN',
  'elk.padding': '[top=20,left=20,bottom=20,right=20]',
};

const GROUP_LAYOUT_OPTIONS: Record<string, string> = {
  'elk.algorithm': 'layered',
  'elk.direction': 'DOWN',
  'elk.spacing.nodeNode': '20',
  'elk.padding': '[top=36,left=12,bottom=12,right=12]',
};

/** Runs ELK layout and returns React Flow nodes + edges with computed positions. */
export async function computeLayout(
  graphData: GraphData
): Promise<{ nodes: Node[]; edges: Edge[] }> {
  if (graphData.nodes.length === 0) {
    return { nodes: [], edges: [] };
  }

  // ── 1. Collect unique namespaces ──────────────────────────────────────────
  const namespaces = [...new Set(graphData.nodes.map(n => n.namespace))].sort();

  // ── 2. Build ELK graph ────────────────────────────────────────────────────
  const elkChildren: ElkNode[] = [
    // Namespace group nodes
    ...namespaces.map(ns => ({
      id: `ns__${ns}`,
      layoutOptions: GROUP_LAYOUT_OPTIONS,
      children: graphData.nodes
        .filter(n => n.namespace === ns)
        .map(n => ({ id: n.id, width: ROS_NODE_W, height: ROS_NODE_H })),
    })),
    // Topic nodes (top-level, not inside any group)
    ...graphData.topics.map(t => ({
      id: `topic__${t.id}`,
      width: TOPIC_NODE_W,
      height: TOPIC_NODE_H,
    })),
  ];

  // Build edges: publisher_node → topic, topic → subscriber_node
  const elkEdges: ElkExtendedEdge[] = graphData.edges.map(e => ({
    id: e.id,
    sources: [e.direction === 'publish' ? e.nodeId : `topic__${e.topicId}`],
    targets: [e.direction === 'publish' ? `topic__${e.topicId}` : e.nodeId],
  }));

  const elkGraph: ElkNode = {
    id: 'root',
    layoutOptions: ROOT_LAYOUT_OPTIONS,
    children: elkChildren,
    edges: elkEdges,
  };

  // ── 3. Run ELK ────────────────────────────────────────────────────────────
  const layouted = await elk.layout(elkGraph);

  // ── 4. Convert to React Flow format ──────────────────────────────────────
  const rfNodes: Node[] = [];
  const rfEdges: Edge[] = [];

  for (const child of layouted.children ?? []) {
    if (child.id.startsWith('ns__')) {
      const ns = child.id.slice('ns__'.length);
      // Group node — position is absolute
      rfNodes.push({
        id: child.id,
        type: 'namespaceGroup',
        position: { x: child.x ?? 0, y: child.y ?? 0 },
        style: { width: child.width, height: child.height },
        data: { namespace: ns },
        selectable: false,
        draggable: false,
      });

      // Child ROS nodes — position is RELATIVE to the group
      for (const rosElkNode of child.children ?? []) {
        const nodeData = graphData.nodes.find(n => n.id === rosElkNode.id);
        if (!nodeData) continue;
        rfNodes.push({
          id: rosElkNode.id,
          type: 'rosNode',
          parentId: child.id,
          extent: 'parent' as const,
          position: { x: rosElkNode.x ?? 0, y: rosElkNode.y ?? 0 },
          data: nodeData,
          draggable: false,
        });
      }
    } else if (child.id.startsWith('topic__')) {
      const topicId = child.id.slice('topic__'.length);
      const topicData = graphData.topics.find(t => t.id === topicId);
      if (!topicData) continue;
      rfNodes.push({
        id: child.id,
        type: 'topicNode',
        position: { x: child.x ?? 0, y: child.y ?? 0 },
        data: topicData,
        draggable: false,
      });
    }
  }

  // Edges: source/target IDs must match the prefixed IDs used above
  for (const edge of graphData.edges) {
    const sourceId = edge.direction === 'publish' ? edge.nodeId : `topic__${edge.topicId}`;
    const targetId = edge.direction === 'publish' ? `topic__${edge.topicId}` : edge.nodeId;
    rfEdges.push({
      id: edge.id,
      source: sourceId,
      target: targetId,
      type: 'communicationEdge',
      data: {
        qosProfile: edge.qosProfile,
        direction: edge.direction,
      },
    });
  }

  return { nodes: rfNodes, edges: rfEdges };
}
```

---

## Step 4 — Update `configurationStore.ts`

Open the existing `src/store/configurationStore.ts`. You need to add the fields listed below. Do not remove anything that is already there — only add.

**Fields to add to the state interface:**

```typescript
// Layout state (persisted via zustand/middleware persist is NOT needed — these are ephemeral)
sidebarCollapsed: boolean;
issuesPanelCollapsed: boolean;
toggleSidebar: () => void;
toggleIssuesPanel: () => void;
```

**Implementations to add inside the `create()` call:**

```typescript
sidebarCollapsed: false,
issuesPanelCollapsed: false,

toggleSidebar: () => set(s => ({ sidebarCollapsed: !s.sidebarCollapsed })),
toggleIssuesPanel: () => set(s => ({ issuesPanelCollapsed: !s.issuesPanelCollapsed })),
```

**Verify** that these fields are present and correctly typed after editing:
- `activeConfigId: string | null`
- `compareConfigId: string | null`
- `setActiveConfig: (id: string | null) => void`
- `setCompareConfig: (id: string | null) => void`
- `resolvedConfigs: Record<string, ResolutionOutput>`
- `storeResolution: (configId: string, result: ResolutionOutput) => void`
- `userConfigs: ExecutionConfiguration[]` (with `persist` middleware)
- `sidebarCollapsed: boolean`
- `issuesPanelCollapsed: boolean`
- `toggleSidebar: () => void`
- `toggleIssuesPanel: () => void`

If any of the first six are missing from the existing store, add them following the same pattern as the others.

---

## Step 5 — Implement `useResolved` hook

**File**: `src/hooks/useResolved.ts`

Replace the existing body (if it is a stub) with this complete implementation.

```typescript
import { useMemo } from 'react';
import { useModelStore } from '../store/modelStore';
import { useConfigurationStore } from '../store/configurationStore';
import {
  hasPreResolvedData,
  graphDataFromRuntime,
  graphDataFromResolution,
} from '../utils/graphConverters';
import { resolveConfiguration } from '../resolver/configurationResolver';
import type { GraphData } from '../types/graph';

export type ResolvedState =
  | { status: 'no-config' }
  | { status: 'pre-resolved'; graphData: GraphData }
  | { status: 'cached'; graphData: GraphData }
  | { status: 'needs-compute' }
  | { status: 'error'; message: string };

/**
 * Returns the resolved graph data for the given config ID, or a status
 * indicating what needs to happen next.
 *
 * - 'no-config'     → configId is null or config not found in model
 * - 'pre-resolved'  → model.runtime has data for this config; converted on the spot
 * - 'cached'        → resolver was already run; result is in the store
 * - 'needs-compute' → user config or unresolved JSON config; Compute button shown
 * - 'error'         → something went wrong
 */
export function useResolved(configId: string | null): ResolvedState {
  const model = useModelStore(s => s.model);
  const resolvedConfigs = useConfigurationStore(s => s.resolvedConfigs);

  return useMemo((): ResolvedState => {
    if (!configId || !model) return { status: 'no-config' };

    // Path 1: already cached from a previous resolver run
    if (resolvedConfigs[configId]) {
      return {
        status: 'cached',
        graphData: graphDataFromResolution(resolvedConfigs[configId]),
      };
    }

    // Path 2: pre-resolved data exists in model.runtime
    if (hasPreResolvedData(model, configId)) {
      return {
        status: 'pre-resolved',
        graphData: graphDataFromRuntime(model, configId),
      };
    }

    // Path 3: user config or JSON config with no pre-resolved data — needs compute
    return { status: 'needs-compute' };
  }, [configId, model, resolvedConfigs]);
}

/**
 * Returns a function that runs the resolver for the given config and stores the result.
 * Call this when the user clicks "Compute".
 */
export function useComputeConfig(): (configId: string) => Promise<void> {
  const model = useModelStore(s => s.model);
  const allConfigs = useConfigurationStore(s => [
    ...(s.userConfigs ?? []),
  ]);
  const storeResolution = useConfigurationStore(s => s.storeResolution);

  return async (configId: string) => {
    if (!model) throw new Error('No model loaded');

    // Find the config — check model configs first, then user configs
    const config =
      model.execution_configurations.find(c => c.id === configId) ??
      allConfigs.find(c => c.id === configId);

    if (!config) throw new Error(`Configuration not found: ${configId}`);

    const result = resolveConfiguration(config, model);
    storeResolution(configId, result);
  };
}
```

---

## Step 6 — Implement `useDiff` hook

**File**: `src/hooks/useDiff.ts`

Replace any existing stub with this implementation.

```typescript
import { useMemo } from 'react';
import { useConfigurationStore } from '../store/configurationStore';
import { useModelStore } from '../store/modelStore';
import {
  graphDataFromRuntime,
  graphDataFromResolution,
  hasPreResolvedData,
} from '../utils/graphConverters';
import type { DiffMap, GraphData } from '../types/graph';

/**
 * Computes a DiffMap comparing base config vs compare config.
 * The map keys are node canonical names and topic IDs.
 * Returns an empty map if either configId is null.
 */
export function useDiff(
  baseConfigId: string | null,
  compareConfigId: string | null
): DiffMap {
  const model = useModelStore(s => s.model);
  const resolvedConfigs = useConfigurationStore(s => s.resolvedConfigs);

  return useMemo((): DiffMap => {
    if (!baseConfigId || !compareConfigId || !model) return new Map();
    if (baseConfigId === compareConfigId) {
      // Same config compared to itself — everything is unchanged
      const gd = getGraphData(model, resolvedConfigs, baseConfigId);
      if (!gd) return new Map();
      const map: DiffMap = new Map();
      for (const n of gd.nodes) map.set(n.id, 'unchanged');
      for (const t of gd.topics) map.set(t.id, 'unchanged');
      return map;
    }

    const base = getGraphData(model, resolvedConfigs, baseConfigId);
    const compare = getGraphData(model, resolvedConfigs, compareConfigId);
    if (!base || !compare) return new Map();

    const map: DiffMap = new Map();

    const baseNodeIds = new Set(base.nodes.map(n => n.id));
    const compareNodeIds = new Set(compare.nodes.map(n => n.id));
    const baseTopicIds = new Set(base.topics.map(t => t.id));
    const compareTopicIds = new Set(compare.topics.map(t => t.id));

    // Nodes
    for (const id of baseNodeIds) {
      map.set(id, compareNodeIds.has(id) ? 'unchanged' : 'removed');
    }
    for (const id of compareNodeIds) {
      if (!baseNodeIds.has(id)) map.set(id, 'added');
    }

    // Topics
    for (const id of baseTopicIds) {
      map.set(id, compareTopicIds.has(id) ? 'unchanged' : 'removed');
    }
    for (const id of compareTopicIds) {
      if (!baseTopicIds.has(id)) map.set(id, 'added');
    }

    return map;
  }, [baseConfigId, compareConfigId, model, resolvedConfigs]);
}

// ─── Private helper ──────────────────────────────────────────────────────────

function getGraphData(
  model: NonNullable<ReturnType<typeof useModelStore>['model']> | null,
  resolvedConfigs: Record<string, unknown>,
  configId: string
): GraphData | null {
  if (!model) return null;
  const cached = resolvedConfigs[configId];
  if (cached) return graphDataFromResolution(cached as Parameters<typeof graphDataFromResolution>[0]);
  if (hasPreResolvedData(model, configId)) return graphDataFromRuntime(model, configId);
  return null;
}
```

---

## Step 7 — Custom React Flow node: `NamespaceGroup`

**File**: `src/components/graph/NamespaceGroup.tsx`

This is a React Flow "group" node — it acts as a container for ROS nodes in the same namespace.

```tsx
import type { NodeProps } from '@xyflow/react';
import styles from './NamespaceGroup.module.css';

interface NamespaceGroupData {
  namespace: string;
}

export function NamespaceGroup({ data }: NodeProps) {
  const d = data as NamespaceGroupData;
  return (
    <div className={styles.group}>
      <div className={styles.label}>{d.namespace}</div>
    </div>
  );
}
```

**File**: `src/components/graph/NamespaceGroup.module.css`

```css
.group {
  width: 100%;
  height: 100%;
  border: 1px solid var(--border-hi);
  border-radius: var(--radius-md);
  background: var(--bg1);
  position: relative;
}

.label {
  position: absolute;
  top: 6px;
  left: 10px;
  font-family: var(--font-mono);
  font-size: 11px;
  color: var(--text2);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  max-width: calc(100% - 20px);
  pointer-events: none;
}
```

---

## Step 8 — Custom React Flow node: `RosNodeComponent`

**File**: `src/components/graph/RosNodeComponent.tsx`

This renders a single running ROS node. It shows the node name, its `package/executable`, and a confidence dot. In diff mode a coloured border is applied via a CSS class.

The node must expose React Flow `Handle` components so edges can connect to it.

```tsx
import { Handle, Position, type NodeProps } from '@xyflow/react';
import { ConfidenceDot } from '../ConfidenceDot';
import type { GraphNodeData } from '../../types/graph';
import styles from './RosNodeComponent.module.css';

export function RosNodeComponent({ data, selected }: NodeProps) {
  const d = data as GraphNodeData;

  const diffClass =
    d.diffStatus === 'added'   ? styles.added :
    d.diffStatus === 'removed' ? styles.removed :
    d.diffStatus === 'changed' ? styles.changed :
    '';

  return (
    <div className={`${styles.node} ${diffClass} ${selected ? styles.selected : ''}`}>
      <Handle type="target" position={Position.Left} />

      <div className={styles.header}>
        <ConfidenceDot confidence={d.confidence} />
        <span className={styles.name}>{d.label}</span>
      </div>
      <div className={styles.impl}>
        {d.package}/{d.executable}
      </div>

      <Handle type="source" position={Position.Right} />
    </div>
  );
}
```

**File**: `src/components/graph/RosNodeComponent.module.css`

```css
.node {
  width: 200px;
  height: 64px;
  background: var(--bg3);
  border: 1px solid var(--border);
  border-radius: var(--radius-md);
  padding: 8px 10px;
  display: flex;
  flex-direction: column;
  justify-content: center;
  gap: 3px;
  cursor: default;
  transition: border-color 0.15s;
}

.node:hover {
  border-color: var(--border-hi);
}

.selected {
  border-color: var(--accent);
}

.header {
  display: flex;
  align-items: center;
  gap: 6px;
}

.name {
  font-family: var(--font-mono);
  font-size: 12px;
  font-weight: 600;
  color: var(--text0);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.impl {
  font-family: var(--font-mono);
  font-size: 10px;
  color: var(--text2);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  padding-left: 16px; /* align under name, past the dot */
}

/* Diff states */
.added   { border-color: var(--diff-added);   background: var(--diff-added-bg);   }
.removed { border-color: var(--diff-removed); background: var(--diff-removed-bg); }
.changed { border-color: var(--diff-changed); background: var(--diff-changed-bg); }
```

---

## Step 9 — Custom React Flow node: `TopicNodeComponent`

**File**: `src/components/graph/TopicNodeComponent.tsx`

A small pill-shaped node for topics.

```tsx
import { Handle, Position, type NodeProps } from '@xyflow/react';
import type { GraphTopicData } from '../../types/graph';
import styles from './TopicNodeComponent.module.css';

export function TopicNodeComponent({ data }: NodeProps) {
  const d = data as GraphTopicData;

  const reliabilityClass =
    d.reliability === 'best_effort' ? styles.bestEffort : styles.reliable;

  const diffClass =
    d.diffStatus === 'added'   ? styles.added :
    d.diffStatus === 'removed' ? styles.removed :
    '';

  return (
    <div className={`${styles.pill} ${reliabilityClass} ${diffClass}`}>
      <Handle type="target" position={Position.Left} />

      <span className={styles.name}>{d.label}</span>
      <span className={styles.type}>{d.messageType}</span>

      <Handle type="source" position={Position.Right} />
    </div>
  );
}
```

**File**: `src/components/graph/TopicNodeComponent.module.css`

```css
.pill {
  width: 160px;
  height: 36px;
  border-radius: 18px;
  border: 1px solid var(--border);
  background: var(--bg2);
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 1px;
  padding: 0 12px;
  cursor: default;
}

.name {
  font-family: var(--font-mono);
  font-size: 10px;
  font-weight: 600;
  color: var(--text0);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  max-width: 100%;
}

.type {
  font-family: var(--font-mono);
  font-size: 9px;
  color: var(--text2);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  max-width: 100%;
}

/* QoS-based colour coding */
.reliable   { border-color: var(--info);  }
.bestEffort { border-color: var(--warn);  }

/* Diff states */
.added   { border-color: var(--diff-added);   background: var(--diff-added-bg);   }
.removed { border-color: var(--diff-removed); background: var(--diff-removed-bg); }
```

---

## Step 10 — Custom React Flow edge: `CommunicationEdge`

**File**: `src/components/graph/CommunicationEdge.tsx`

A directed arrow edge that shows QoS details in a tooltip on hover.

```tsx
import {
  BaseEdge,
  EdgeLabelRenderer,
  getBezierPath,
  type EdgeProps,
} from '@xyflow/react';
import type { QoSProfile } from '../../types/common';
import styles from './CommunicationEdge.module.css';
import { useState } from 'react';

interface CommunicationEdgeData {
  qosProfile: QoSProfile;
  direction: 'publish' | 'subscribe';
}

export function CommunicationEdge({
  id, sourceX, sourceY, targetX, targetY,
  sourcePosition, targetPosition, data,
}: EdgeProps) {
  const [hovered, setHovered] = useState(false);
  const d = data as CommunicationEdgeData | undefined;

  const [edgePath, labelX, labelY] = getBezierPath({
    sourceX, sourceY, sourcePosition,
    targetX, targetY, targetPosition,
  });

  const qos = d?.qosProfile;

  return (
    <>
      <BaseEdge
        id={id}
        path={edgePath}
        style={{ stroke: 'var(--border-hi)', strokeWidth: 1.5 }}
        markerEnd="url(#arrowhead)"
        interactionWidth={12}
      />

      {/* Invisible hover zone */}
      <path
        d={edgePath}
        fill="none"
        stroke="transparent"
        strokeWidth={12}
        onMouseEnter={() => setHovered(true)}
        onMouseLeave={() => setHovered(false)}
        style={{ cursor: 'default' }}
      />

      {hovered && qos && (
        <EdgeLabelRenderer>
          <div
            className={styles.tooltip}
            style={{
              transform: `translate(-50%, -100%) translate(${labelX}px,${labelY - 8}px)`,
            }}
          >
            <div className={styles.row}>
              <span className={styles.key}>reliability</span>
              <span className={styles.val}>{qos.reliability}</span>
            </div>
            <div className={styles.row}>
              <span className={styles.key}>durability</span>
              <span className={styles.val}>{qos.durability}</span>
            </div>
            <div className={styles.row}>
              <span className={styles.key}>history</span>
              <span className={styles.val}>
                {qos.history}{qos.depth !== undefined ? ` (${qos.depth})` : ''}
              </span>
            </div>
          </div>
        </EdgeLabelRenderer>
      )}
    </>
  );
}
```

**File**: `src/components/graph/CommunicationEdge.module.css`

```css
.tooltip {
  position: absolute;
  background: var(--bg3);
  border: 1px solid var(--border-hi);
  border-radius: var(--radius-sm);
  padding: 6px 8px;
  pointer-events: none;
  z-index: 100;
  min-width: 140px;
}

.row {
  display: flex;
  justify-content: space-between;
  gap: 12px;
  font-size: 11px;
  line-height: 1.5;
}

.key {
  font-family: var(--font-mono);
  color: var(--text2);
}

.val {
  font-family: var(--font-mono);
  color: var(--text0);
}
```

**Add the arrowhead SVG marker**: In `ComputedGraph.tsx` (Step 14), you will place this inside the React Flow `<ReactFlow>` element. It must be declared once:

```tsx
<defs>
  <marker
    id="arrowhead"
    markerWidth="8"
    markerHeight="8"
    refX="6"
    refY="3"
    orient="auto"
  >
    <path d="M0,0 L0,6 L8,3 z" fill="var(--border-hi)" />
  </marker>
</defs>
```

Inject this by passing it as `children` to `<ReactFlow>` — React Flow forwards unknown children into the internal SVG.

---

## Step 11 — `CompareBar`

**File**: `src/views/Configurations/CompareBar.tsx`

```tsx
import { useModelStore } from '../../store/modelStore';
import { useConfigurationStore } from '../../store/configurationStore';
import styles from './CompareBar.module.css';

export function CompareBar() {
  const model = useModelStore(s => s.model);
  const activeId  = useConfigurationStore(s => s.activeConfigId);
  const compareId = useConfigurationStore(s => s.compareConfigId);
  const setActive  = useConfigurationStore(s => s.setActiveConfig);
  const setCompare = useConfigurationStore(s => s.setCompareConfig);
  const userConfigs = useConfigurationStore(s => s.userConfigs);

  const allConfigs = [
    ...(model?.execution_configurations ?? []),
    ...(userConfigs ?? []),
  ];

  return (
    <div className={styles.bar}>
      <label className={styles.label} htmlFor="base-config-select">Base</label>
      <select
        id="base-config-select"
        className={styles.select}
        value={activeId ?? ''}
        onChange={e => setActive(e.target.value || null)}
      >
        <option value="">— select —</option>
        {allConfigs.map(c => (
          <option key={c.id} value={c.id}>{c.name}</option>
        ))}
      </select>

      <span className={styles.vs}>vs</span>

      <label className={styles.label} htmlFor="compare-config-select">Compare</label>
      <select
        id="compare-config-select"
        className={styles.select}
        value={compareId ?? ''}
        onChange={e => setCompare(e.target.value || null)}
      >
        <option value="">— none —</option>
        {allConfigs.map(c => (
          <option key={c.id} value={c.id}>{c.name}</option>
        ))}
      </select>
    </div>
  );
}
```

**File**: `src/views/Configurations/CompareBar.module.css`

```css
.bar {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 8px 16px;
  border-bottom: 1px solid var(--border);
  background: var(--bg1);
  flex-shrink: 0;
}

.label {
  font-size: 11px;
  color: var(--text2);
  text-transform: uppercase;
  letter-spacing: 0.05em;
}

.select {
  background: var(--bg2);
  border: 1px solid var(--border);
  border-radius: var(--radius-sm);
  color: var(--text0);
  font-family: var(--font-mono);
  font-size: 12px;
  padding: 4px 8px;
  cursor: pointer;
  min-width: 160px;
}

.select:focus {
  outline: none;
  border-color: var(--accent);
}

.vs {
  color: var(--text2);
  font-size: 12px;
  padding: 0 4px;
}
```

---

## Step 12 — `CommandSidebar`

**File**: `src/views/Configurations/CommandSidebar.tsx`

The sidebar shows commands for the active config. It is collapsible. When collapsed, it shows only a single toggle icon strip (40px wide). When expanded, it shows the full command list (240px wide).

The "Compute" button is shown only when `resolvedState.status === 'needs-compute'`. It calls `computeConfig(activeConfigId)`. While computing, it shows "Computing…" and is disabled.

```tsx
import { useState } from 'react';
import { useModelStore } from '../../store/modelStore';
import { useConfigurationStore } from '../../store/configurationStore';
import { useComputeConfig } from '../../hooks/useResolved';
import type { ResolvedState } from '../../hooks/useResolved';
import styles from './CommandSidebar.module.css';

interface Props {
  resolvedState: ResolvedState;
}

export function CommandSidebar({ resolvedState }: Props) {
  const collapsed = useConfigurationStore(s => s.sidebarCollapsed);
  const toggle    = useConfigurationStore(s => s.toggleSidebar);
  const activeId  = useConfigurationStore(s => s.activeConfigId);
  const userConfigs = useConfigurationStore(s => s.userConfigs);
  const model = useModelStore(s => s.model);
  const computeConfig = useComputeConfig();
  const [computing, setComputing] = useState(false);
  const [computeError, setComputeError] = useState<string | null>(null);

  const allConfigs = [
    ...(model?.execution_configurations ?? []),
    ...(userConfigs ?? []),
  ];
  const activeConfig = allConfigs.find(c => c.id === activeId);
  const commands = activeConfig?.execution_commands ?? [];

  async function handleCompute() {
    if (!activeId) return;
    setComputing(true);
    setComputeError(null);
    try {
      await computeConfig(activeId);
    } catch (err) {
      setComputeError(err instanceof Error ? err.message : 'Resolver error');
    } finally {
      setComputing(false);
    }
  }

  return (
    <aside className={`${styles.sidebar} ${collapsed ? styles.collapsed : ''}`}>
      {/* Toggle button — always visible */}
      <button
        className={styles.toggleBtn}
        onClick={toggle}
        aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
        title={collapsed ? 'Expand' : 'Collapse'}
      >
        {collapsed ? '›' : '‹'}
      </button>

      {!collapsed && (
        <div className={styles.content}>
          <div className={styles.sectionTitle}>Commands</div>

          {commands.length === 0 && (
            <p className={styles.empty}>No commands.</p>
          )}

          {commands.map((cmd, i) => (
            <div key={i} className={styles.command}>
              <span className={styles.cmdType}>{cmd.type}</span>
              <span className={styles.cmdTarget}>
                {cmd.type === 'launch'
                  ? cmd.launch_file
                  : `${cmd.package}/${cmd.executable}`}
              </span>
              {cmd.type === 'launch' && cmd.arguments && Object.keys(cmd.arguments).length > 0 && (
                <div className={styles.args}>
                  {Object.entries(cmd.arguments).map(([k, v]) => (
                    <span key={k} className={styles.arg}>{k}={v}</span>
                  ))}
                </div>
              )}
            </div>
          ))}

          {resolvedState.status === 'needs-compute' && (
            <div className={styles.computeArea}>
              <button
                className={styles.computeBtn}
                onClick={handleCompute}
                disabled={computing}
              >
                {computing ? 'Computing…' : 'Compute'}
              </button>
              {computeError && (
                <p className={styles.computeError}>{computeError}</p>
              )}
            </div>
          )}
        </div>
      )}
    </aside>
  );
}
```

**File**: `src/views/Configurations/CommandSidebar.module.css`

```css
.sidebar {
  width: 240px;
  flex-shrink: 0;
  background: var(--bg1);
  border-right: 1px solid var(--border);
  display: flex;
  flex-direction: column;
  overflow: hidden;
  transition: width 0.2s ease;
  position: relative;
}

.collapsed {
  width: 40px;
}

.toggleBtn {
  position: absolute;
  top: 8px;
  right: 8px;
  width: 24px;
  height: 24px;
  background: none;
  border: 1px solid var(--border);
  border-radius: var(--radius-sm);
  color: var(--text1);
  font-size: 14px;
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 1;
  flex-shrink: 0;
}

.toggleBtn:hover {
  background: var(--bg2);
  color: var(--text0);
}

.content {
  padding: 40px 12px 12px;
  display: flex;
  flex-direction: column;
  gap: 8px;
  overflow-y: auto;
  flex: 1;
}

.sectionTitle {
  font-size: 10px;
  text-transform: uppercase;
  letter-spacing: 0.08em;
  color: var(--text2);
  margin-bottom: 4px;
}

.command {
  background: var(--bg2);
  border: 1px solid var(--border);
  border-radius: var(--radius-sm);
  padding: 8px;
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.cmdType {
  font-family: var(--font-mono);
  font-size: 9px;
  text-transform: uppercase;
  color: var(--accent);
  letter-spacing: 0.06em;
}

.cmdTarget {
  font-family: var(--font-mono);
  font-size: 11px;
  color: var(--text0);
  word-break: break-all;
}

.args {
  display: flex;
  flex-wrap: wrap;
  gap: 4px;
  margin-top: 4px;
}

.arg {
  font-family: var(--font-mono);
  font-size: 10px;
  background: var(--bg3);
  padding: 1px 5px;
  border-radius: var(--radius-sm);
  color: var(--text1);
}

.empty {
  font-size: 12px;
  color: var(--text2);
}

.computeArea {
  margin-top: 8px;
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.computeBtn {
  background: var(--accent-bg);
  border: 1px solid var(--accent);
  border-radius: var(--radius-sm);
  color: var(--accent);
  font-family: var(--font-mono);
  font-size: 12px;
  padding: 6px;
  cursor: pointer;
  width: 100%;
  transition: background 0.15s;
}

.computeBtn:hover:not(:disabled) {
  background: var(--accent);
  color: var(--bg0);
}

.computeBtn:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

.computeError {
  font-size: 11px;
  color: var(--error);
  word-break: break-word;
}
```

---

## Step 13 — `DiffLegend`

**File**: `src/views/Configurations/DiffLegend.tsx`

```tsx
import { useDiff } from '../../hooks/useDiff';
import { useConfigurationStore } from '../../store/configurationStore';
import styles from './DiffLegend.module.css';

export function DiffLegend() {
  const activeId  = useConfigurationStore(s => s.activeConfigId);
  const compareId = useConfigurationStore(s => s.compareConfigId);
  const diffMap = useDiff(activeId, compareId);

  if (!compareId || diffMap.size === 0) return null;

  const counts = { added: 0, removed: 0, changed: 0, unchanged: 0 };
  for (const status of diffMap.values()) counts[status]++;

  return (
    <div className={styles.legend} role="status" aria-label="Diff summary">
      {counts.added   > 0 && <span className={styles.added}>   ● Added ({counts.added})</span>}
      {counts.removed > 0 && <span className={styles.removed}> ● Removed ({counts.removed})</span>}
      {counts.changed > 0 && <span className={styles.changed}> ● Changed ({counts.changed})</span>}
      {counts.unchanged > 0 && <span className={styles.unchanged}>● Unchanged ({counts.unchanged})</span>}
    </div>
  );
}
```

**File**: `src/views/Configurations/DiffLegend.module.css`

```css
.legend {
  display: flex;
  gap: 16px;
  padding: 6px 12px;
  font-family: var(--font-mono);
  font-size: 11px;
  background: var(--bg1);
  border-bottom: 1px solid var(--border);
  flex-shrink: 0;
}

.added     { color: var(--diff-added);   }
.removed   { color: var(--diff-removed); }
.changed   { color: var(--diff-changed); }
.unchanged { color: var(--text2);        }
```

---

## Step 14 — `IssuesSummaryPanel`

**File**: `src/views/Configurations/IssuesSummaryPanel.tsx`

Shows issues scoped to the active config. The panel header is always visible (32px). Clicking it toggles the body (expanded height: 200px).

```tsx
import { useModelStore } from '../../store/modelStore';
import { useConfigurationStore } from '../../store/configurationStore';
import { SeverityTag } from '../../components/SeverityTag';
import styles from './IssuesSummaryPanel.module.css';

export function IssuesSummaryPanel() {
  const model    = useModelStore(s => s.model);
  const activeId = useConfigurationStore(s => s.activeConfigId);
  const collapsed = useConfigurationStore(s => s.issuesPanelCollapsed);
  const toggle   = useConfigurationStore(s => s.toggleIssuesPanel);

  const issues = (model?.issues ?? []).filter(
    issue => issue.execution_configuration_id === activeId   // ← verify field name from layer6.ts
  );

  const criticalCount = issues.filter(i => i.severity === 'critical').length;
  const errorCount    = issues.filter(i => i.severity === 'error').length;
  const warnCount     = issues.filter(i => i.severity === 'warning').length;

  const badgeText = issues.length > 0
    ? `${issues.length} issue${issues.length !== 1 ? 's' : ''}`
    : 'No issues';

  return (
    <div className={`${styles.panel} ${collapsed ? styles.collapsed : ''}`}>
      <button className={styles.header} onClick={toggle} aria-expanded={!collapsed}>
        <span className={styles.title}>Issues</span>
        <span className={`${styles.badge} ${criticalCount > 0 ? styles.critical : ''}`}>
          {badgeText}
          {issues.length > 0 && (
            <span className={styles.breakdown}>
              {criticalCount > 0 && ` · ${criticalCount} critical`}
              {errorCount    > 0 && ` · ${errorCount} error${errorCount !== 1 ? 's' : ''}`}
              {warnCount     > 0 && ` · ${warnCount} warning${warnCount !== 1 ? 's' : ''}`}
            </span>
          )}
        </span>
        <span className={styles.chevron}>{collapsed ? '▲' : '▼'}</span>
      </button>

      {!collapsed && (
        <div className={styles.body}>
          {issues.length === 0 ? (
            <p className={styles.empty}>No issues for this configuration.</p>
          ) : (
            <ul className={styles.list}>
              {issues.slice(0, 20).map(issue => (
                <li key={issue.id} className={styles.row}>
                  <SeverityTag severity={issue.severity} />       {/* ← verify field name */}
                  <span className={styles.desc}>{issue.description}</span>  {/* ← verify field name */}
                </li>
              ))}
              {issues.length > 20 && (
                <li className={styles.more}>+{issues.length - 20} more — see Issues tab</li>
              )}
            </ul>
          )}
        </div>
      )}
    </div>
  );
}
```

**File**: `src/views/Configurations/IssuesSummaryPanel.module.css`

```css
.panel {
  background: var(--bg1);
  border-top: 1px solid var(--border);
  flex-shrink: 0;
  display: flex;
  flex-direction: column;
  max-height: 232px; /* 32px header + 200px body */
  transition: max-height 0.2s ease;
}

.collapsed {
  max-height: 32px;
}

.header {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 0 12px;
  height: 32px;
  background: none;
  border: none;
  cursor: pointer;
  width: 100%;
  text-align: left;
  flex-shrink: 0;
}

.title {
  font-size: 11px;
  text-transform: uppercase;
  letter-spacing: 0.07em;
  color: var(--text2);
}

.badge {
  font-family: var(--font-mono);
  font-size: 11px;
  color: var(--text1);
  flex: 1;
}

.critical .badge,
.badge.critical {
  color: var(--critical);
}

.breakdown {
  color: var(--text2);
}

.chevron {
  font-size: 9px;
  color: var(--text2);
}

.body {
  overflow-y: auto;
  height: 200px;
  padding: 4px 12px 8px;
}

.list {
  list-style: none;
  padding: 0;
  margin: 0;
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.row {
  display: flex;
  align-items: flex-start;
  gap: 8px;
  padding: 4px 0;
  border-bottom: 1px solid var(--border);
}

.desc {
  font-size: 12px;
  color: var(--text0);
  line-height: 1.4;
}

.empty,
.more {
  font-size: 12px;
  color: var(--text2);
  padding: 4px 0;
}
```

---

## Step 15 — `EmptyGraphState`

**File**: `src/views/Configurations/EmptyGraphState.tsx`

```tsx
import styles from './EmptyGraphState.module.css';

interface Props {
  reason: 'no-model' | 'no-config' | 'needs-compute' | 'no-nodes' | 'error';
  message?: string;
}

const MESSAGES: Record<Props['reason'], string> = {
  'no-model':      'Load a HAROS2 model to explore configurations.',
  'no-config':     'Select a configuration from the Base dropdown above.',
  'needs-compute': 'Click Compute in the sidebar to resolve this configuration.',
  'no-nodes':      'This configuration resolves to zero running nodes.',
  'error':         'Resolution failed.',
};

export function EmptyGraphState({ reason, message }: Props) {
  return (
    <div className={styles.container}>
      <div className={styles.icon}>⬡</div>
      <p className={styles.message}>{message ?? MESSAGES[reason]}</p>
    </div>
  );
}
```

**File**: `src/views/Configurations/EmptyGraphState.module.css`

```css
.container {
  flex: 1;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 12px;
  color: var(--text2);
}

.icon {
  font-size: 48px;
  opacity: 0.2;
}

.message {
  font-size: 14px;
  max-width: 320px;
  text-align: center;
  line-height: 1.5;
}
```

---

## Step 16 — `ComputedGraph`

This is the React Flow canvas. It is the most complex component. Read this step completely before writing a single line of code.

**File**: `src/views/Configurations/ComputedGraph.tsx`

**How it works:**
1. Receives `graphData: GraphData` as a prop (already resolved and converted upstream)
2. Receives `diffMap: DiffMap` as a prop (empty map when not in diff mode)
3. On mount and whenever `graphData` or `diffMap` changes, runs the ELK layout asynchronously
4. While layout is running, shows a loading indicator in the centre
5. After layout completes, stores positioned nodes/edges in local state and renders `<ReactFlow>`
6. Applies diff status to node data before passing to React Flow

**React Flow `nodeTypes` and `edgeTypes` must be defined OUTSIDE the component** — if you define them inside the function body, React Flow re-mounts every node on every render. This is the most common mistake.

```tsx
import { useEffect, useState, useCallback } from 'react';
import {
  ReactFlow,
  Background,
  Controls,
  MiniMap,
  type Node,
  type Edge,
} from '@xyflow/react';
import '@xyflow/react/dist/style.css';

import { NamespaceGroup }       from '../../components/graph/NamespaceGroup';
import { RosNodeComponent }     from '../../components/graph/RosNodeComponent';
import { TopicNodeComponent }   from '../../components/graph/TopicNodeComponent';
import { CommunicationEdge }    from '../../components/graph/CommunicationEdge';
import { computeLayout }        from '../../utils/elkLayout';
import type { GraphData, DiffMap } from '../../types/graph';
import styles from './ComputedGraph.module.css';

// ── Define OUTSIDE the component — never inside ───────────────────────────────
const NODE_TYPES = {
  namespaceGroup: NamespaceGroup,
  rosNode:        RosNodeComponent,
  topicNode:      TopicNodeComponent,
};

const EDGE_TYPES = {
  communicationEdge: CommunicationEdge,
};

// ─────────────────────────────────────────────────────────────────────────────

interface Props {
  graphData: GraphData;
  diffMap: DiffMap;
}

export function ComputedGraph({ graphData, diffMap }: Props) {
  const [nodes, setNodes] = useState<Node[]>([]);
  const [edges, setEdges] = useState<Edge[]>([]);
  const [layoutRunning, setLayoutRunning] = useState(false);

  useEffect(() => {
    if (graphData.nodes.length === 0 && graphData.topics.length === 0) {
      setNodes([]);
      setEdges([]);
      return;
    }

    // Apply diff statuses to the graphData before layout
    const patchedGraphData: GraphData = {
      ...graphData,
      nodes: graphData.nodes.map(n => ({
        ...n,
        diffStatus: diffMap.size > 0
          ? (diffMap.get(n.id) ?? 'unchanged')
          : undefined,
      })),
      topics: graphData.topics.map(t => ({
        ...t,
        diffStatus: diffMap.size > 0
          ? (diffMap.get(t.id) ?? 'unchanged')
          : undefined,
      })),
    };

    let cancelled = false;
    setLayoutRunning(true);

    computeLayout(patchedGraphData)
      .then(({ nodes: n, edges: e }) => {
        if (cancelled) return;
        setNodes(n);
        setEdges(e);
      })
      .catch(err => {
        if (cancelled) return;
        console.error('ELK layout failed:', err);
        setNodes([]);
        setEdges([]);
      })
      .finally(() => {
        if (!cancelled) setLayoutRunning(false);
      });

    return () => { cancelled = true; };
  }, [graphData, diffMap]);

  // React Flow nodes are read-only in this viewer (no dragging, no editing)
  const onNodesChange = useCallback(() => {/* intentionally empty */}, []);
  const onEdgesChange = useCallback(() => {/* intentionally empty */}, []);

  return (
    <div className={styles.canvas}>
      {layoutRunning && (
        <div className={styles.loadingOverlay}>
          <span className={styles.spinner} aria-label="Computing layout" />
        </div>
      )}

      <ReactFlow
        nodes={nodes}
        edges={edges}
        nodeTypes={NODE_TYPES}
        edgeTypes={EDGE_TYPES}
        onNodesChange={onNodesChange}
        onEdgesChange={onEdgesChange}
        fitView
        fitViewOptions={{ padding: 0.15 }}
        minZoom={0.2}
        maxZoom={3}
        proOptions={{ hideAttribution: false }}
        nodesDraggable={false}
        nodesConnectable={false}
        elementsSelectable={true}
      >
        <Background color="var(--border)" gap={20} size={1} />
        <Controls showInteractive={false} />
        <MiniMap
          nodeColor={n => {
            if (n.type === 'namespaceGroup') return 'var(--bg2)';
            if (n.type === 'topicNode') return 'var(--info)';
            return 'var(--accent)';
          }}
          maskColor="rgba(14,17,23,0.7)"
          style={{ background: 'var(--bg1)', border: '1px solid var(--border)' }}
        />

        {/* SVG arrowhead marker — injected into React Flow's internal SVG */}
        <defs>
          <marker
            id="arrowhead"
            markerWidth="8"
            markerHeight="8"
            refX="6"
            refY="3"
            orient="auto"
          >
            <path d="M0,0 L0,6 L8,3 z" fill="var(--border-hi)" />
          </marker>
        </defs>
      </ReactFlow>
    </div>
  );
}
```

**File**: `src/views/Configurations/ComputedGraph.module.css`

```css
.canvas {
  flex: 1;
  position: relative;
  overflow: hidden;
}

/* Override React Flow's default background to match our theme */
.canvas :global(.react-flow__background) {
  background: var(--bg0);
}

.loadingOverlay {
  position: absolute;
  inset: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  background: rgba(14, 17, 23, 0.6);
  z-index: 10;
}

.spinner {
  width: 24px;
  height: 24px;
  border: 2px solid var(--border-hi);
  border-top-color: var(--accent);
  border-radius: 50%;
  animation: spin 0.8s linear infinite;
}

@keyframes spin {
  to { transform: rotate(360deg); }
}
```

---

## Step 17 — `ConfigurationsView` (the top-level wiring)

**File**: `src/views/ConfigurationsView.tsx`

Replace the entire file content with this.

```tsx
import { useEffect } from 'react';
import { useModelStore } from '../store/modelStore';
import { useConfigurationStore } from '../store/configurationStore';
import { useResolved }  from '../hooks/useResolved';
import { useDiff }      from '../hooks/useDiff';
import { CompareBar }         from './Configurations/CompareBar';
import { CommandSidebar }     from './Configurations/CommandSidebar';
import { ComputedGraph }      from './Configurations/ComputedGraph';
import { DiffLegend }         from './Configurations/DiffLegend';
import { IssuesSummaryPanel } from './Configurations/IssuesSummaryPanel';
import { EmptyGraphState }    from './Configurations/EmptyGraphState';
import { ModelLoader }        from '../components/ModelLoader';
import styles from './ConfigurationsView.module.css';

export default function ConfigurationsView() {
  const model     = useModelStore(s => s.model);
  const activeId  = useConfigurationStore(s => s.activeConfigId);
  const compareId = useConfigurationStore(s => s.compareConfigId);
  const setActive = useConfigurationStore(s => s.setActiveConfig);
  const userConfigs = useConfigurationStore(s => s.userConfigs);

  // Auto-select the first available config when a model loads
  // and nothing is selected yet.
  useEffect(() => {
    if (!model) return;
    if (activeId) return; // already have a selection

    const allConfigs = [
      ...model.execution_configurations,
      ...(userConfigs ?? []),
    ];
    if (allConfigs.length > 0) {
      setActive(allConfigs[0].id);
    }
  }, [model, activeId, setActive, userConfigs]);

  const resolvedState = useResolved(activeId);
  const diffMap = useDiff(activeId, compareId);

  // ── No model loaded ────────────────────────────────────────────────────────
  if (!model) {
    return (
      <div className={styles.centred}>
        <ModelLoader />
      </div>
    );
  }

  // ── Determine what to show in the graph area ───────────────────────────────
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
```

**File**: `src/views/ConfigurationsView.module.css`

```css
.view {
  display: flex;
  flex-direction: column;
  height: 100%;
  overflow: hidden;
}

.centred {
  display: flex;
  align-items: center;
  justify-content: center;
  height: 100%;
}

.workspace {
  flex: 1;
  display: flex;
  overflow: hidden;
  min-height: 0; /* required for flex children to respect overflow */
}

.graphArea {
  flex: 1;
  display: flex;
  flex-direction: column;
  overflow: hidden;
  min-width: 0; /* required so flex doesn't push sidebar out */
}
```

---

## Step 18 — Import the React Flow stylesheet in `main.tsx`

Open `src/main.tsx`. Ensure this import is present (add it if not):

```typescript
import '@xyflow/react/dist/style.css';
```

It must come **before** your own `styles/global.css` import. If it comes after, React Flow's default styles will overwrite your CSS variable overrides.

---

## Step 19 — Register the route in `App.tsx`

Open `src/App.tsx`. Ensure the configurations route imports `ConfigurationsView` (not the placeholder). If it currently imports a placeholder, replace the import:

```typescript
// Old (if present):
// import ConfigurationsView from './views/ConfigurationsViewPlaceholder';

// New:
import ConfigurationsView from './views/ConfigurationsView';
```

The route itself should already be `/configurations`. Do not change it.

---

## Step 20 — Validate field names (CRITICAL)

Before running the app, do this field-name audit. Open each file listed, find the type, and fill in the table.

| File                            | Type         | Field for canonical name | Field for namespace | Field for exec_config_id |
|---------------------------------|--------------|--------------------------|---------------------|--------------------------|
| `src/types/layer4.ts`           | `Node`       |                          |                     |                          |
| `src/types/layer4.ts`           | `Publication`| `topic_name`?            | —                   |                          |
| `src/types/layer4.ts`           | `Subscription`| `topic_name`?           | —                   |                          |
| `src/types/layer5.ts`           | `Topic`      | `id`? `name`?            | —                   |                          |
| `src/resolver/types.ts`         | `ResolvedNode`|                         |                     | —                        |
| `src/resolver/types.ts`         | `ResolvedPublication`| `topicName`?    | —                   | —                        |
| `src/types/layer6.ts`           | `Issue`      | —                        | —                   |                          |

Go through `src/utils/graphConverters.ts` and `src/views/Configurations/IssuesSummaryPanel.tsx`. Every comment that says `← verify field name` must be replaced with the actual field name you found in the table above.

Do not skip this step. A wrong field name produces silent 0-length arrays and an empty graph with no error message.

---

## Acceptance Criteria Checklist

Work through these in order. Do not move to the next item until the current one passes.

**Graph renders:**
- [ ] Load a model with pre-resolved configs. The Configurations tab auto-selects the first config and shows the graph without clicking Compute.
- [ ] The graph shows namespace group boxes. ROS nodes are inside their group. Topic pills are outside/between groups.
- [ ] At least one directed edge connects a ROS node to a topic pill.
- [ ] Hovering an edge shows a tooltip with `reliability`, `durability`, and `history` fields.
- [ ] The minimap in the bottom-right shows the graph outline.

**Empty states:**
- [ ] Selecting "— select —" in the Base dropdown shows "Select a configuration" message.
- [ ] A config with zero nodes shows "zero running nodes" message.

**Sidebar:**
- [ ] The sidebar shows the commands for the active config.
- [ ] Clicking the collapse button collapses the sidebar to 40px. The graph expands to fill the space.
- [ ] Expanding restores the sidebar.
- [ ] For a config without pre-resolved data and not yet computed, the "Compute" button appears.
- [ ] Clicking Compute shows "Computing…" while running, then the graph appears.
- [ ] If the resolver throws (malformed config), an error message appears below the Compute button.

**Diff mode:**
- [ ] Selecting a second config in the Compare dropdown adds a coloured diff legend above the graph.
- [ ] Nodes present only in the base config have red borders.
- [ ] Nodes present only in the compare config have green borders. *(Note: the compare config's nodes are shown as "added" from the base's perspective. In practice the graph shows the BASE config's nodes — the compare config's additional nodes do not appear as physical nodes in the graph unless you swap base/compare.)*
- [ ] Selecting "— none —" in Compare removes the legend and returns nodes to their default style.

**Issues panel:**
- [ ] The panel header shows issue count for the active config.
- [ ] Clicking the header toggles the panel open/closed.
- [ ] Switching to a config with no issues shows "No issues for this configuration."
- [ ] Switching configs updates the issue list.

**Persistence:**
- [ ] Reload the page. The selected config is NOT restored (activeConfigId is not persisted — this is correct; the auto-select logic re-runs on load).
- [ ] `userConfigs` in localStorage is preserved across reloads (this was Phase 5/store work — verify it still works).

---

## Common Mistakes to Avoid

**1. Defining `nodeTypes` inside the component function.**
This is the single most common React Flow mistake. It causes every node to unmount and remount on every render, making the graph flicker. `NODE_TYPES` and `EDGE_TYPES` must be module-level constants.

**2. Forgetting `extent: 'parent'` on child nodes.**
Without this, a child node can be dragged outside its namespace group. Even though `nodesDraggable={false}` prevents dragging, always include `extent: 'parent'` as a safeguard.

**3. Wrong position for child nodes.**
ELK gives *absolute* positions. React Flow expects child node positions *relative to the parent*. The ELK layout code already subtracts the parent's position — do not modify this logic.

**4. Topic node IDs without prefix in edges.**
Edges must use the `topic__` prefixed IDs (`topic__/sensors/image_raw`), not the raw topic name. The `elkLayout.ts` file handles this internally. If you ever construct edges manually, remember the prefix.

**5. Missing `@xyflow/react/dist/style.css` import.**
Without it, React Flow renders broken — missing drag handles, wrong z-index on nodes, invisible controls. The import must come before your own stylesheets.

**6. Using `useEffect` inside the ELK layout function.**
`computeLayout` is a plain `async` function. Do not add `useEffect` inside it. It is called from a `useEffect` in `ComputedGraph` — that's the boundary.

**7. Not handling the `cancelled` flag in the ELK `useEffect`.**
The effect runs whenever `graphData` or `diffMap` changes. If the user switches configs quickly, multiple ELK calls can be in flight. The `cancelled = true` teardown prevents a stale result from overwriting a newer one. Do not remove it.