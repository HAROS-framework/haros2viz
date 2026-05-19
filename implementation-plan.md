# Phase 3 — Codebase View: Launch Tree (detailed implementation plan)

Status: Ready for implementation
Estimated duration: 1 week
Depends on: Phase 0 (types, stores, routing), Phase 1 (shared components), Phase 2 (Codebase drill-down)

Overview
--------
Phase 3 ports the prototype launch tree UI into React components and integrates it into the Codebase View at Level 2a. The UI is data-driven from the loaded `model.launch_descriptions` and presents an interactive, collapsible launch tree alongside a flexible detail pane that renders substitutions, IR expressions, and provenance.

Design decisions (finalized)
----------------------------
- Reuse the prototype's structure and design tokens in `styles/variables.css`.
- Localize expand/collapse state inside `TreeNode` components; centralize selection via a small hook `useLaunchTreeSelection()` backed by `uiStore`.
- `renderIR` and `renderSubstitution` are pure utilities; `renderIR` returns human-readable strings but does not attempt to evaluate expressions.
- Substitutions are shown only in the detail panel (tree labels remain compact).
- Detail pane width is flexible (use flex layout; `flex-grow` for detail pane). No fixed px width.
- Performance optimisation (virtualisation) is deferred — profile first and apply targeted optimisations if necessary.
- Leave a TODO placeholder for the Phase 7 "Add to config" button (no active behaviour in Phase 3).

Architecture summary
--------------------
High-level component responsibilities:

- `views/Codebase/LaunchTreeView.tsx` (container)
	- Loads `LaunchDescription` from `modelStore` via `useModel()` or `useLaunchActions(launchDescriptionId)` hook.
	- Provides the top-level layout and wiring between tree pane and detail pane.

- `components/LaunchTree/*` (presentational)
	- `TreeNode` (recursive) — renders a single action and its children.
	- `TreeRow` — the clickable row with toggle, chip, label, condition badge, confidence dot.
	- `ActionChip` — type abbr and color.
	- `ConditionBadge` — displays `if ...` using `renderIR`.
	- `DetailPanel` — fully renders substitutions, conditions, provenance for the selected action.

- Utilities
	- `utils/irRenderer.ts` — `renderIR(expr): string`, `renderTreeLabel(action): string` (tree label behaviour: compact; substitutions hidden)
	- `utils/renderers.tsx` — `renderSubstitution(subst): ReactElement | string` (already exists; extend if needed)

Implementation steps
--------------------

Step 1 — Utilities (priority)
- Create `src/utils/irRenderer.ts` with:
	- `renderIR(expr: IRExpression): string` — pure function, whitelist supported ops (`eq`, `neq`, `and`, `or`, `not`, `launch_arg_get`, `param_get`, `feature_selected`, `lifecycle_state_active`). Unknown ops return `‹unknown›`.
	- `renderTreeLabel(action: LaunchAction): string` — compact tree label: show package/executable for `node`, `→ included_launch_id` for `include`, `group` for `group` (namespace shown in detail), declare/set show names only.
- Add `src/utils/irRenderer.test.ts` covering operators, deep nesting, unknown ops, null inputs.

Step 2 — Presentational components (scaffold + unit tests)
- Files to create under `src/components/LaunchTree/`:
	- `TreeNode.tsx` (recursive)
	- `TreeRow.tsx`
	- `TreeToggle.tsx`
	- `ActionChip.tsx`
	- `ConditionBadge.tsx`
	- `DetailPanel.tsx`
	- CSS modules: `TreeNode.module.css`, `TreeRow.module.css`, `ActionChip.module.css`, `ConditionBadge.module.css`, `DetailPanel.module.css`
- Implement `TreeNode` as a pure functional component with `isCollapsed` state, stable `key` usage, and `React.memo` where helpful.
- Unit tests: snapshot tests and interaction tests for collapse/expand and selection hooks.

Step 3 — Container view
- Create `src/views/Codebase/LaunchTreeView.tsx`:
	- Two-column flex layout (left tree, right flexible detail pane).
	- Use `useModel()` (or `useLaunchActions`) to obtain `launch_descriptions` and pass root actions to `TreeNode`.
	- Hook up a TODO comment for Phase 7 Add-to-config button: `{/* TODO: Phase 7 Add to config button */}` in header.
	- Wrap view with an `ErrorBoundary` to avoid whole-view crashes.

Step 4 — Routing & uiStore
- Modify `src/views/Codebase/index.tsx` to render `LaunchTreeView` when `uiStore.codebaseLevel.type === 'launch'`.
- Ensure `src/store/uiStore.ts` includes `selectedActionId` and expose selectors/setters; implement `useLaunchTreeSelection()` hook that reads/writes that value.

Step 5 — Styling
- Use design tokens from `src/styles/variables.css`.
- Port relevant prototype CSS rules into component CSS modules, adopting the class names used by components.

Step 6 — Testing
- Unit tests (Vitest): `renderIR`, `renderSubstitution`, `TreeRow` snapshots.
- Component tests (React Testing Library): verify tree rendering, collapse/expand, selection updates `DetailPanel` content, keyboard accessibility.
- Integration test: `LaunchTreeView` with a fixture `LaunchDescription` covering node/include/group/push_namespace and conditions.
- E2E (Playwright): a single happy-path test verifying navigation and detail panel contents.

Step 7 — Validation & performance
- Add `scripts/bench/generateLargeLaunch.js` that synthesizes large `LaunchDescription` fixtures for profiling.
- Use React Profiler (dev-only route or test harness) to capture mount/render times; acceptance threshold: 1000 synthetic nodes mount within ~2s on a dev machine — tune as necessary.

Step 8 — Pre-merge checklist
- `tsc --noEmit` passes (project uses `strict: true`)
- `npm run lint` passes
- Unit and component tests pass
- Accessibility smoke test (keyboard navigation) passes
- TODO comment for Phase 7 Add-to-config button present in `LaunchTreeView` header

Validation & edge cases (explicit)
--------------------------------
- Empty launch description: show a centered message `No actions in this file`.
- Missing action references: skip missing children, log debug warning, show `— missing action —` placeholder in the tree.
- Unresolved substitutions in detail: render as `<unresolved>` dimmed.
- Unknown IR ops: render `‹unknown›` and surface a console.warn (emitted by a dev-only wrapper, not the pure function).

Accessibility & i18n
---------------------
- Tree rows: `role="treeitem"`, `tabIndex=0`, Enter to select, basic Arrow key navigation (up/down) support.
- Toggle: `aria-expanded` state, accessible label.
- Strings centralized in a small `i18n` object for future translation.

Developer practices
-------------------
- Container/presentational separation, small hooks for wiring, pure utilities, defensive rendering, exhaustive TypeScript switches with `assertNever` helper.
- Add `index.ts` in `src/components/LaunchTree` to re-export components for easier imports and tests.

Acceptance criteria (runnable)
-----------------------------
Manual quick checks:
1. `npm run dev`
2. Load the example JSON via `ModelLoader`.
3. Navigate: Workspace → Package → Launch file; confirm tree appears.
4. Expand/collapse nodes, select a node, verify detail panel shows substitutions and provenance.

Automated commands (CI):
```bash
npm run lint
npm test -- --watch=false
npm run test:ui -- --ci
# optional
npx playwright test
```

Developer checklist (pre-merge)
- [ ] `tsc --noEmit` passes
- [ ] `npm run lint` passes
- [ ] Unit tests for `renderIR` and `renderSubstitution` present and passing
- [ ] Component tests for `TreeNode` and `LaunchTreeView` passing
- [ ] Integration test covers selection and detail rendering
- [ ] Accessibility checks performed

Notes / TODOs
------------
- Phase 7: implement Add-to-config behaviour; Phase 3 leaves a passive placeholder and a clear TODO comment in `LaunchTreeView` header.
- Phase 5: resolver will provide evaluated substitutions and `resolved` flags — UI will adopt those when available.

