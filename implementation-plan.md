# Phase 2 Implementation Plan — Codebase View Levels 0 & 1

## Overview

Build the Codebase view shell and package drill-down flow. Phase 2 should implement workspace/package navigation, package summary cards, package detail layout, breadcrumbs, and a small dependency modal. Keep the focus on data presentation and navigation; do not implement the launch tree or node details yet.

---

## Phase 2 Tasks

### 1. Codebase shell and navigation wiring

- Convert `src/views/CodebaseView.tsx` from placeholder to a shell component.
- Use `useUIStore()` and `useModel()`.
- Render `WorkspaceLevel` when `codebaseLevel.type === 'workspace'`.
- Render `PackageDetail` when `codebaseLevel.type === 'package'`.
- Render `Breadcrumb` at the top of the Codebase view.
- Keep `codebaseLevel.type === 'launch'` and `nodeImpl` as future placeholders or null states.

### 2. Breadcrumb component

- Add `src/components/layout/Breadcrumb.tsx`.
- Show: Workspace > package name.
- When the breadcrumb workspace item is clicked, call `navigateCodebase({ type: 'workspace' })`.
- When the package item is active, render it as plain text.
- Use accessible text and simple markup.

### 3. Workspace level package cards

- Add `src/views/Codebase/WorkspaceLevel.tsx`.
- Read the first workspace from `model.workspaces[0]`.
- For each package, calculate:
  - `nodeImplCount` via `model.node_implementations.filter((ni) => ni.package === pkg.name).length`
  - `launchCount` via heuristic filter of `model.launch_descriptions` using `launch_file_id` path and `package.path`
  - `issueCount` by matching `issue.location.file_path` prefix against `pkg.path`
- Render package cards with name, version, build system, counts, and issue badge.
- Add click handling to navigate to package detail: `navigateCodebase({ type: 'package', packageId: pkg.id })`.
- Include a header with workspace name and `Dep graph` button.

### 4. Package detail layout

- Add `src/views/Codebase/PackageDetail.tsx`.
- Find the package by `package.id` from `model.workspaces[0].packages`.
- Build left column: launch file list.
  - Filter launch descriptions by package path heuristics.
  - If no launch descriptions map cleanly, render a helpful empty state.
  - Render each launch row with `launch_file_id`, format, and a placeholder for future status.
- Build right column: node implementation list.
  - Filter `model.node_implementations` by `package === pkg.name`.
  - Show package node impl count and list each implementation name/executable.
- Add a package issue summary panel under the columns.
  - Filter issues to the package using file path matching.
  - Show severity counts and a short issue list.
- Add click handlers for launch and node rows that set `uiStore.codebaseLevel` to `launch` or `nodeImpl`.
  - The target state may show an "unimplemented" placeholder for now.

### 5. Modal and dependency graph

- Add `src/components/layout/Modal.tsx`.
  - Overlay wrapper
  - Close button and Escape key handler
  - Optional `onClose` callback
- Add `src/views/Codebase/PackageDepsModal.tsx`.
  - Use `model.workspaces[0].packages` and lightweight dependency inference.
  - Render a simple list of package names and dependency arrows, or a minimalist graph.
- Extend `src/views/CodebaseView.tsx` to render the modal when `activeModal?.type === 'package-deps'`.
- Use `useUIStore().openModal({ type: 'package-deps', packageId })` from the workspace header button.

### 6. Styling and CSS modules

- Add CSS modules for the new view components: `CodebaseView.module.css`, `WorkspaceLevel.module.css`, `PackageDetail.module.css`, `Breadcrumb.module.css`, `Modal.module.css`.
- Use global tokens from `src/styles/variables.css`.
- Keep styling consistent with the existing dark theme and spacing.
- Avoid inline styles except for incidental layout in React markup.

### 7. Focused tests and validation

- Add component tests for `CodebaseView`, `WorkspaceLevel`, and `PackageDetail`.
- Add helper tests for package metric derivation and package issue filtering.
- Add one test for breadcrumb navigation between workspace and package.
- Add one test for the package dependency modal opening.

---

## Relevant Files

- `src/views/CodebaseView.tsx`
- `src/views/Codebase/WorkspaceLevel.tsx`
- `src/views/Codebase/PackageDetail.tsx`
- `src/components/layout/Breadcrumb.tsx`
- `src/components/layout/Modal.tsx`
- `src/views/Codebase/PackageDepsModal.tsx`
- `src/store/uiStore.ts`
- `src/styles/variables.css`
- `src/test/**` for new tests

---

## Verification Checklist

- [ ] `CodebaseView` renders `WorkspaceLevel` for the workspace state.
- [ ] Package cards render name, version, build system, node count, launch count, and issue count.
- [ ] Clicking a package card switches to package detail and updates the breadcrumb.
- [ ] Package detail shows the selected package name, launch list, node list, and package issues.
- [ ] Breadcrumb workspace click returns to the workspace overview.
- [ ] The dependency graph modal opens and closes.
- [ ] Empty states render when there are no package-specific launches or issues.

---

## Review & Optimization Notes

- Prioritize navigation and package summary; do not implement launch-tree details or node detail pages yet.
- Add a utility module for package-related filters if the same heuristics are used in both workspace and package detail.
- Validate path-based package matching with a dedicated unit test, because the model does not explicitly link launch files to packages.
- Ensure the modal state is generic and reusable, rather than coupling it to a single package graph.
- Confirm the breadcrumb uses `package.id`, not `package.name`, for navigation state.
- Add tests for the case where `model.workspaces[0]` is missing or empty if the app should handle malformed models gracefully.

---

## Missing Tests / Validation Discovered

- [ ] No explicit test yet for invalid `packageId` navigation.
- [ ] Need a test for package issue matching when `location` is null or the issue is global.
- [ ] Need a validation test for the `Dep graph` modal open/close cycle.
- [ ] Need a manual scenario for package launch attribution heuristics to ensure fallback behavior is acceptable.
