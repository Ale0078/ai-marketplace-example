---
type: regex
weight: 1
pattern: 'vi\.stubEnv\(\s*[''\"]STALE_DAYS'
target: { source: file, path: relative-age.test.ts }
---

Code: STALE_DAYS is set through vi.stubEnv.
