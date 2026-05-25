# Deviations and Decisions

- Added `deviations.md` as requested to document implementation tradeoffs and deviations.
- The plan assumes runtime entities include `execution_configuration_id` and `namespace` fields, but the current `src/types/layer4.ts` definitions do not include those fields. I implemented runtime graph conversion using local type extensions and safe fallbacks rather than modifying all layer4 runtime types globally.
- `namespace` is derived from `canonical_name` when absent, to support the current type definitions and still render grouped nodes.
- I kept the pre-resolved runtime conversion path but made it robust to missing runtime metadata.
