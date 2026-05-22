## Plan: Phase 5 Resolver Implementation

TL;DR: Implement a pure client-side resolver pipeline in `src/resolver`, reuse the existing runtime shape types from `src/types/layer4.ts` and `src/types/layer5.ts`, add lightweight resolver hooks, and cover the pipeline with focused Vitest tests.

Steps
1. Create resolver types and a stable output contract.
   - Add `src/resolver/types.ts`.
   - Export types for `EvaluationContext`, `InterpretedNodeAction`, `ResolutionIssue`, and `ResolutionOutput`.
   - Reuse existing `Node`, `Publication`, `Subscription`, `Timer`, `Parameter`, and `Topic` types for resolved runtime entities.
   - Define `DiffStatus` and canonical identifier string shapes (`node:<canonical_name>`, `topic:<topic_name>`).
   - Keep the resolver boundary pure: inputs are `ExecutionConfiguration` and `Model`, outputs are plain data objects.

2. Implement the IR evaluator.
   - Add `src/resolver/irEvaluator.ts`.
   - Implement `evaluateIR` with support for `eq`, `neq`, `and`, `or`, `not`, `launch_arg_get`, `param_get`, `feature_selected`, `var_get`, and `unknown`.
   - Implement `evaluateConditions` that returns `true`, `false`, or `null` for indeterminate results.
   - Optimize by returning early on short-circuit logic and avoiding repeated object copies when evaluation context is unchanged.
   - Add `src/resolver/__tests__/irEvaluator.test.ts`.

3. Implement launch description interpretation.
   - Add `src/resolver/launchInterpreter.ts`.
   - Implement `resolveSubstitution` for all `LaunchSubstitution` variants and return `null` for unresolved environment variables without default values.
   - Implement `interpretLaunchDescription` and recursive `walkSequence`, using `Map<string, LaunchDescription>` for fast lookup.
   - Support `declare_argument`, `set_parameter`, `push_namespace`, `group`, `include`, and `node` action types.
   - Manage a lightweight `ScopeContext` with `namespaceStack`, `parameters`, and `argumentValues` and update evaluation context only when values change.
   - Track condition indeterminacy and apply a small confidence penalty rather than full exclusion for unknown evaluations.
   - Add `src/resolver/__tests__/launchInterpreter.test.ts`.

4. Implement node instantiation and communication extraction.
   - Add `src/resolver/nodeInstantiator.ts`.
   - Implement `instantiateNodes` to match each interpreted `NodeAction` to a `NodeImplementation` using a `Map` keyed on `${package}/${executable}`.
   - Compute canonical node names from resolved namespace and either explicit node name or executable.
   - Generate deterministic `Node.id` values from a stable base such as `${configId}:${sourceActionId}` and preserve action provenance.
   - Emit `ResolutionIssue` records for missing implementations, unresolved substitutions, and duplicate canonical node names.
   - Implement `instantiateCommunication` to build `Publication` and `Subscription` entries consistent with `src/types/layer4.ts`, filtering declarations by creation conditions.
   - Apply remappings to publication and subscription topic names after instantiation.
   - Add `src/resolver/__tests__/nodeInstantiator.test.ts`.

5. Implement topic derivation.
   - Add `src/resolver/topicDeriver.ts`.
   - Group publications and subscriptions by `(topic_name, message_type)` and build `Topic` output objects with publisher/subscriber ID arrays.
   - Preserve QoS provenance by creating topic-level `provenance` from the first contributing entity or a synthesized default.
   - Optimize by using a single pass over publications and subscriptions and `Map` grouping.
   - Add `src/resolver/__tests__/topicDeriver.test.ts`.

6. Add conflict detection utilities.
   - Add `src/resolver/conflictDetector.ts`.
   - Export helpers for duplicate canonical node names and topic collisions.
   - Use these helpers inside `nodeInstantiator` or at the orchestration layer.
   - Add `src/resolver/__tests__/conflictDetector.test.ts`.

7. Build the orchestration entrypoint.
   - Add `src/resolver/configurationResolver.ts`.
   - Implement `resolveConfiguration(config, model)`.
   - Create fast lookup maps for `model.launch_descriptions` and `model.node_implementations` at the start.
   - For each `ExecutionCommand`:
     - resolve `launch` commands through the interpreter with command arguments and config global parameters,
     - create minimal interpreted node actions for `run` commands.
   - Instantiate nodes, publications, subscriptions, and topics in sequence.
   - Aggregate `resolutionIssues` from every stage.
   - Keep this module pure and free from React/store side effects.
   - Add `src/resolver/__tests__/configurationResolver.test.ts`.

8. Add resolver hooks that fit existing store conventions.
   - Add `src/hooks/useResolved.ts`.
   - Implement `useResolved(configId: string): ResolutionOutput | null` or equivalent selector.
   - Use `useModelStore` and `useConfigurationStore` similarly to existing hooks, returning cached resolution results when available.
   - Add `src/hooks/useDiff.ts`.
   - Implement diffing between two `ResolutionOutput` objects using canonical keys and return `Map<string, DiffStatus>`.
   - Optimize by computing node/topic diff maps using a single pass through each resolved output.
   - Add `src/hooks/__tests__/useDiff.test.ts`.

9. Extend test factories when needed.
   - Update `src/test/factories.ts` with builders for `LaunchDescription`, `NodeAction`, `GroupAction`, `IncludeAction`, `ExecutionConfiguration`, and any helper launch substitution shapes.
   - Keep fixtures minimal and consistent with existing test style.

10. Validate and verify.
   - Run `npm test -- --run src/resolver/__tests__ src/hooks/__tests__/useDiff.test.ts`.
   - Confirm tests cover:
     - literal and operator evaluation in `irEvaluator`, including short-circuit logic.
     - launch argument defaults, include mappings, group/namespace propagation, and conditional node exclusion in `launchInterpreter`.
     - node instantiation, missing implementation handling, and duplicate canonical name issues in `nodeInstantiator`.
     - topic grouping and publisher/subscriber wiring in `topicDeriver`.
     - full configuration resolution and `run` command handling in `configurationResolver`.
     - diff status results in `useDiff`.
   - Add a regression test for `resolveConfiguration` with `use_camera=false` excluding a conditionally-created node.

Relevant files
- `src/resolver/types.ts`
- `src/resolver/irEvaluator.ts`
- `src/resolver/launchInterpreter.ts`
- `src/resolver/nodeInstantiator.ts`
- `src/resolver/topicDeriver.ts`
- `src/resolver/conflictDetector.ts`
- `src/resolver/configurationResolver.ts`
- `src/hooks/useResolved.ts`
- `src/hooks/useDiff.ts`
- `src/resolver/__tests__/irEvaluator.test.ts`
- `src/resolver/__tests__/launchInterpreter.test.ts`
- `src/resolver/__tests__/nodeInstantiator.test.ts`
- `src/resolver/__tests__/topicDeriver.test.ts`
- `src/resolver/__tests__/conflictDetector.test.ts`
- `src/resolver/__tests__/configurationResolver.test.ts`
- `src/hooks/__tests__/useDiff.test.ts`
- `src/test/factories.ts`

Verification
1. Unit tests pass: run `npm test -- --run src/resolver/__tests__ src/hooks/__tests__/useDiff.test.ts`.
2. Confirm `resolveConfiguration` returns empty nodes/topics for an empty `execution_commands` list.
3. Confirm `interpretLaunchDescription` excludes nodes when a launch condition evaluates to false.
4. Confirm duplicate canonical node names appear as `ResolutionIssue` in `configurationResolver`.
5. Confirm `useDiff(configA, configB)` returns `removed` for nodes only in A and `added` for nodes only in B.
6. Confirm `useResolved` returns cached results when called again for the same config.

Decisions
- Keep Phase 5 strictly algorithmic: no UI wiring in this phase.
- Reuse existing runtime layer types (`Node`, `Publication`, `Subscription`, `Topic`) to keep the API consistent with the repo.
- Store resolved outputs in `configurationStore.resolvedConfigs` as a plain object with `configId` keys; do not persist resolution state.
- Keep resolver modules pure and free of React/store side effects.

Architecture and optimization notes
- Primary data structures are `Map` and `Set` for fast lookup; avoid repeated array scans across launches and node implementations.
- Build lookup maps once per resolution and reuse them in interpreter and instantiation.
- Use deterministic node IDs and canonical-name keys so diffing remains stable.
- Keep `ScopeContext` updates minimal and only clone when values actually change.
- Use a single pass to derive topics from publications and subscriptions.
- Implement diff status maps with one pass through base and compare outputs.

Further Considerations
1. If the model later provides runtime `nodes/publications/subscriptions/topics` directly, it can be surfaced as an alternate source in Phase 6.
2. Use canonical identifiers for diffing rather than object identity.
3. Prefer unit tests for behavior and deterministic outputs over broad integration tests in this phase.