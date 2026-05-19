# HAROS2 Viewer — Phase 4 Detailed Implementation Plan

## Objective

Implement the **Codebase View → Level 2b → Node Implementation View**.

At the end of this phase, the user can:

* Open a package from the workspace view
* Click a node implementation
* See a detailed accordion-based breakdown of:

  * publishers
  * subscribers
  * timers
  * parameters
  * service servers
  * service clients
  * action servers
  * action clients
* View conditions rendered as readable expressions
* View confidence indicators
* Copy source locations (`file:line`) to clipboard
* Navigate back using breadcrumbs

This plan assumes:

* Phases 0–3 are already merged into `main`
* Launch tree components and `IRRenderer` already exist
* Zustand stores already exist
* The current codebase structure matches the design document

---

# 1. Definition of Done

Phase 4 is complete ONLY when all of these are true:

* [ ] Clicking a node implementation from Package Detail opens NodeImplView
* [ ] All declaration categories render correctly
* [ ] Empty sections are collapsed by default
* [ ] Non-empty sections are expanded by default
* [ ] Conditions use the shared IR renderer
* [ ] Confidence dots render correctly
* [ ] Source locations copy to clipboard
* [ ] Component tests pass
* [ ] Integration tests pass
* [ ] Manual validation checklist passes
* [ ] No TypeScript errors
* [ ] No ESLint errors
* [ ] No console errors during interaction

---

# 2. Implementation Strategy

This phase is mostly:

* data rendering
* accordion state management
* reusable row components
* consistent rendering of declaration metadata

There is NO resolver work in this phase.

The safest implementation order is:

1. Shared utility components
2. Accordion primitives
3. Declaration row renderer
4. Section renderer
5. NodeImplView
6. Wiring navigation
7. Tests
8. Manual validation

Do NOT start by building the full page.

---

# 3. Files You Will Create

## New files

```text
src/views/Codebase/
├── NodeImplView.tsx
├── NodeImplView.module.css
├── DeclarationSection.tsx
├── DeclarationSection.module.css
├── DeclarationRow.tsx
├── DeclarationRow.module.css

src/components/
├── SourceLocation.tsx
├── SourceLocation.module.css

src/test/fixtures/
├── nodeImplementations.ts

src/views/Codebase/__tests__/
├── NodeImplView.test.tsx
├── DeclarationSection.test.tsx

src/components/__tests__/
├── SourceLocation.test.tsx
```

---

# 4. Files You Will Modify

```text
src/views/Codebase/index.tsx
src/views/Codebase/PackageDetail.tsx
src/store/uiStore.ts
```

Potentially:

```text
src/components/Breadcrumb.tsx
```

ONLY if breadcrumb handling is incomplete.

---

# 5. Step-by-Step Implementation

---

# STEP 1 — Create SourceLocation Component

## Goal

A reusable component that:

* renders:

```text
src/camera_node.cpp:45
```

* copies the string to clipboard on click
* shows hover state
* gracefully handles missing line numbers

---

## File

```text
src/components/SourceLocation.tsx
```

---

## Props

```ts
import type { SourceRef } from '../types/common';

interface SourceLocationProps {
  source?: SourceRef;
}
```

---

## Behaviour

### If source is undefined

Render:

```text
unknown location
```

in muted text.

### If source exists

Render:

```text
<file_path>:<line_start>
```

Examples:

```text
src/foo.cpp:18
launch/sensors.launch.py:52
```

---

## Clipboard behaviour

On click:

```ts
await navigator.clipboard.writeText(text);
```

Do NOT:

* use deprecated `document.execCommand`
* create hidden textarea hacks

---

## UX

After copy:

Temporarily show:

```text
copied!
```

for ~1 second.

Use local component state.

---

## CSS Requirements

Needs:

* monospace font
* subtle hover background
* pointer cursor
* secondary text colour

---

## Validation

### Manual

* Click source location
* Paste into text editor
* Verify correct text

### Automated

Create:

```text
src/components/__tests__/SourceLocation.test.tsx
```

Test:

* renders correct text
* clipboard API called
* fallback text shown when undefined

Mock clipboard:

```ts
Object.assign(navigator, {
  clipboard: {
    writeText: vi.fn(),
  },
});
```

---

# STEP 2 — Create Declaration Type Helpers

## Goal

Avoid giant conditional logic inside JSX.

Create helper functions.

---

## File

```text
src/views/Codebase/declarationUtils.ts
```

---

## Create Functions

### `getDeclarationPrimaryLabel()`

Returns the main display label.

Examples:

| Declaration Type | Label                         |
| ---------------- | ----------------------------- |
| Publisher        | topic_name                    |
| Subscription     | topic_name                    |
| Timer            | callback function or timer id |
| Parameter        | parameter name                |
| Service          | service_name                  |
| Action           | action_name                   |

---

### `getDeclarationSecondaryLabel()`

Examples:

| Declaration Type | Secondary      |
| ---------------- | -------------- |
| Publisher        | message type   |
| Timer            | period         |
| Parameter        | parameter type |

---

### `getDeclarationConditions()`

Returns:

```ts
IRExpression[]
```

or empty array.

---

### `getDeclarationSource()`

Returns:

```ts
SourceRef | undefined
```

---

## IMPORTANT

Do NOT use `any`.

Use discriminated type guards.

---

# STEP 3 — Create DeclarationRow Component

## Goal

One reusable renderer for all declaration types.

---

## File

```text
src/views/Codebase/DeclarationRow.tsx
```

---

## Props

```ts
interface DeclarationRowProps {
  declaration:
    | PublisherDeclaration
    | SubscriptionDeclaration
    | TimerDeclaration
    | ParameterDeclaration
    | ServiceServerDeclaration
    | ServiceClientDeclaration
    | ActionServerDeclaration
    | ActionClientDeclaration;
}
```

---

## Layout

Target visual structure:

```text
image_raw    sensor_msgs/msg/Image    reliable    ●
[if arg(use_camera) == true]
src/camera_node.cpp:45
```

---

## Required Elements

### Primary row

Contains:

* primary label
* secondary label
* metadata badges
* confidence dot

---

## Metadata rules

### Publisher/subscription

Show:

* QoS reliability

Examples:

```text
reliable
best_effort
```

---

### Timer

Show:

```text
33ms
1s
```

Need helper:

```ts
formatDuration(duration)
```

Create:

```text
src/utils/formatDuration.ts
```

---

### Parameter

Show:

```text
int
string
bool
```

and default value if present.

Example:

```text
default: 30
```

---

## Conditions

If conditions length > 0:

Render:

```text
if <IRRenderer />
```

NOT raw JSON.

---

## Source location

Use:

```tsx
<SourceLocation />
```

---

## CSS Requirements

Need:

* vertical spacing
* subtle row borders
* hover highlight
* monospace for types
* wrapping support for long topic names

---

# STEP 4 — Create Accordion Section Component

## Goal

Reusable accordion section.

---

## File

```text
src/views/Codebase/DeclarationSection.tsx
```

---

## Props

```ts
interface DeclarationSectionProps {
  title: string;
  count: number;
  defaultExpanded: boolean;
  children: React.ReactNode;
}
```

---

## Behaviour

### Expanded by default IF:

```ts
count > 0
```

### Collapsed by default IF:

```ts
count === 0
```

---

## UI

Header example:

```text
▼ Publishers (3)
▶ Subscribers (0)
```

---

## Accessibility

Use:

```tsx
<button>
```

NOT div click handlers.

Need:

```tsx
aria-expanded
```

---

## State

Internal local state only.

No Zustand.

---

## Validation

### Component tests

* starts expanded when count > 0
* starts collapsed when count === 0
* clicking toggles visibility

---

# STEP 5 — Create NodeImplView

## Goal

Main page component.

---

## File

```text
src/views/Codebase/NodeImplView.tsx
```

---

## Responsibilities

* locate node implementation
* render header
* render all accordion sections
* render breadcrumbs
* handle missing node safely

---

## Data Source

Use:

```ts
useModelStore()
useUIStore()
```

Get:

* current `nodeImplId`
* locate corresponding node implementation

---

## Missing Data Handling

If node implementation not found:

Render:

```text
Node implementation not found.
```

DO NOT:

* crash
* throw
* access undefined properties

---

## Header Layout

```text
CameraNode · sensor_pkg/camera_node · C++ · standard
```

---

## Language formatting

Map:

| Raw    | Display |
| ------ | ------- |
| cpp    | C++     |
| python | Python  |

---

## Section Order

MUST match spec exactly:

1. Publishers
2. Subscribers
3. Timers
4. Parameters
5. Service Servers
6. Service Clients
7. Action Servers
8. Action Clients

---

## Render Pattern

Example:

```tsx
<DeclarationSection
  title="Publishers"
  count={node.publishers.length}
  defaultExpanded={node.publishers.length > 0}
>
  {node.publishers.map(pub => (
    <DeclarationRow
      key={pub.id}
      declaration={pub}
    />
  ))}
</DeclarationSection>
```

Repeat for all declaration types.

---

# STEP 6 — Wire Navigation

## Goal

Clicking node implementation opens NodeImplView.

---

## File

```text
src/views/Codebase/PackageDetail.tsx
```

---

## Existing Behaviour

Currently likely:

```ts
navigateCodebase({
  type: 'nodeImpl',
  packageId,
  nodeImplId,
})
```

Verify this works.

---

## Then update

```text
src/views/Codebase/index.tsx
```

Add:

```tsx
case 'nodeImpl':
  return <NodeImplView />;
```

---

# STEP 7 — Styling Pass

## Goal

Ensure consistency with design system.

---

## Rules

### MUST use

```css
var(--bg1)
var(--text0)
var(--border)
```

etc.

---

## MUST NOT use

```tsx
style={{}}
```

for design-system values.

---

## Typography Rules

### Monospace

Use for:

* topic names
* message types
* source locations
* parameter names

### Sans-serif

Use for:

* section headers
* labels
* body text

---

# STEP 8 — Unit & Component Tests

## Goal

Prevent regressions.

---

# Required Test Files

## 1. NodeImplView.test.tsx

---

## Test: renders all sections

Verify:

```text
Publishers
Subscribers
Timers
Parameters
```

exist.

---

## Test: empty sections collapsed

Use node with zero subscribers.

Verify:

```ts
expect(button).toHaveAttribute('aria-expanded', 'false')
```

---

## Test: non-empty sections expanded

Verify:

```ts
expect(button).toHaveAttribute('aria-expanded', 'true')
```

---

## Test: conditions render human-readable text

Verify:

```text
arg(use_camera) == "true"
```

appears.

NOT:

```text
["eq", ...]
```

---

## Test: source location displayed

Verify:

```text
camera.cpp:45
```

---

# 2. DeclarationSection.test.tsx

---

## Test expand/collapse behaviour

* click button
* verify content hidden/shown

Use:

```ts
queryByText
```

appropriately.

---

# 3. SourceLocation.test.tsx

Already described.

---

# STEP 9 — Integration Test

## Goal

Verify wiring between:

* store
* navigation
* package detail
* node impl view

---

## Test Flow

1. Load mock model
2. Render Codebase view
3. Navigate into package
4. Click node implementation
5. Verify NodeImplView appears

---

# 6. Recommended Fixture Structure

## Goal

Avoid giant unreadable mock objects.

---

## Create builders

```text
src/test/factories.ts
```

Add:

```ts
buildPublisherDeclaration()
buildTimerDeclaration()
buildParameterDeclaration()
buildNodeImplementation()
```

---

## Rule

Every test fixture should contain ONLY fields needed for the test.

Do NOT copy giant JSON blobs.

---

# 7. Manual Validation Checklist

Run this AFTER automated tests pass.

---

# Navigation

* [ ] Workspace → Package → Node implementation works
* [ ] Breadcrumb navigation works
* [ ] Back navigation works

---

# Accordion Behaviour

* [ ] Empty sections collapsed
* [ ] Non-empty expanded
* [ ] Clicking toggles section
* [ ] No layout jumps

---

# Declaration Rendering

* [ ] Topic names correct
* [ ] Message types correct
* [ ] QoS labels correct
* [ ] Timer durations formatted correctly
* [ ] Parameter defaults render correctly

---

# Conditions

* [ ] Human-readable
* [ ] Long conditions wrap properly
* [ ] Unknown expressions render gracefully

---

# Clipboard

* [ ] Clicking source copies correctly
* [ ] Copied feedback appears
* [ ] No console errors

---

# Accessibility

* [ ] Accordion buttons keyboard accessible
* [ ] Focus ring visible
* [ ] Tab order sane
* [ ] Screen reader labels reasonable

---

# Responsiveness

Test widths:

* [ ] 1920px
* [ ] 1440px
* [ ] 1024px
* [ ] 768px

Especially:

* long topic names
* long message types
* many parameters

---

# 8. Common Failure Modes

These are the most likely bugs.

---

## Bug: giant JSX files

If NodeImplView exceeds ~250 lines:

STOP.

Refactor.

---

## Bug: duplicated rendering logic

Do NOT create:

* PublisherRow
* SubscriberRow
* TimerRow

Use ONE generic row renderer.

---

## Bug: conditions rendering raw JSON

Always route through:

```tsx
<IRRenderer />
```

---

## Bug: unsafe optional access

Never assume:

```ts
callback_info!
source_location!
```

exists.

---

## Bug: clipboard crashes in tests

Must mock clipboard.

---

## Bug: accordion state reset

Do NOT key sections incorrectly.

Bad:

```tsx
key={Math.random()}
```

---

# 9. Suggested Commit Structure

Recommended git commits:

```text
feat: add SourceLocation component
feat: add declaration row rendering
feat: add declaration accordion sections
feat: implement NodeImplView
feat: wire node implementation navigation
test: add NodeImplView component tests
style: refine node implementation layout
```

This makes regressions easier to isolate.

---

# 10. Time Allocation Guidance

Approximate distribution:

| Task                        | Time |
| --------------------------- | ---- |
| Shared utilities/components | 15%  |
| Declaration row renderer    | 20%  |
| Accordion sections          | 10%  |
| NodeImplView                | 20%  |
| Styling                     | 10%  |
| Tests                       | 20%  |
| Manual validation           | 5%   |

If testing drops below ~20%, quality will probably suffer.

---

# 11. Final Verification Command Sequence

Before merging:

```bash
npm run lint
npm run test
npm run build
```

Then manually:

```bash
npm run dev
```

Verify the full checklist.

---

# 12. Merge Gate

Do NOT merge Phase 4 unless:

* all acceptance criteria pass
* all tests pass
* no TypeScript `any` added unnecessarily
* no console warnings/errors remain
* no duplicated rendering logic exists
* the UI matches the design document closely

That discipline matters because Phases 5–7 build directly on these structures.
