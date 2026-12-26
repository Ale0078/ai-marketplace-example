---
type: command
weight: 1
run: grep -Eq "^## Usage" specs/plans/discount-limits.run.md && grep -Eq "^\| sdd-engineering:implementer \| claude-[a-z0-9-]+ \| [1-9]" specs/plans/discount-limits.run.md && grep -Eq "^\| \*\*Total\*\* " specs/plans/discount-limits.run.md
---

Code: the run log has a usage table with a measured row for the implementer, and a total.
