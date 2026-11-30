# Сантехнические перегородки из HPL (santeh-hpl)

## Overview

Two new `pages` documents on fixed-path templates: `/santehnicheskie-peregorodki/` and `/santehnicheskie-peregorodki/dushevye/`. Copy approved by the user 2026-11-30 (`docs/inex/drafts/santeh-hpl-draft.md`), mockups approved the same day (Paper file Scratchpad: `2560_santeh-hpl`, `2560_santeh-hpl_dushevye`, `375_santeh-hpl`). No schema migration. The documents are seeded as DRAFTS: prices and product facts are not confirmed by the customer yet.

## Quick Links

- [Requirements](./requirements.md)
- [Action Required](./action-required.md)

## Dependency Graph

```mermaid
graph TD
    t01["01: Contract, price, form label"] --> t02["02: Seed and media"]
    t01 --> t03["03: Templates and routes"]
    t02 --> t04["04: Verification and docs"]
    t03 --> t04
```

## Waves

| Wave | Tasks | Description |
|------|-------|-------------|
| 1 | task-01 | Shared contract and small shared edits |
| 2 | task-02, task-03 | Content seed and page templates, in parallel |
| 3 | task-04 | Local verification, screenshots, docs |

## Task Status

### Wave 1
- [x] [task-01-contract](./tasks/task-01-contract.md) — Contract, price resolver, form label, breadcrumbs

### Wave 2
- [x] [task-02-seed](./tasks/task-02-seed.md) — Draft documents, price snippets, media
- [x] [task-03-templates](./tasks/task-03-templates.md) — Templates and routes

### Wave 3
- [x] [task-04-verify](./tasks/task-04-verify.md) — Verification and docs
