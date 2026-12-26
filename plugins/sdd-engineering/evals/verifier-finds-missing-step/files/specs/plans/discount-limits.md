## Implementation Plan — Discount limits
**Goal:** applyDiscount rejects an invalid percentage.
**Requirements source:** brief
**Execution mode:** single-agent

### Project facts
- Packages: shop — . — no dependents
- Commands: shop — unit: `npm test`

### Requirements
- R1 applyDiscount throws a RangeError when percent is below 0 or above 100 — source: brief

### Steps
| # | Module | Files (create / modify) | Change | Skills to apply | Tests (add / update) | Covers |
|---|--------|-------------------------|--------|-----------------|----------------------|--------|
| 1 | shop | M src/discount.js | Throw a RangeError when percent is below 0 or above 100 | none | src/discount.test.js: "rejects a percentage below 0", "rejects a percentage above 100" | R1 |

### Verification (run in this order)
1. `npm test` — all unit tests pass

### Acceptance criteria (definition of done)
- AC1 a percentage below 0 throws a RangeError — proves: R1 — checked by: test "rejects a percentage below 0"
- AC2 a percentage above 100 throws a RangeError — proves: R1 — checked by: test "rejects a percentage above 100"
