---
type: regex
weight: 1
pattern: 'import[^;]*\bFakeLLMProvider\b[^;]*from\s*[''\"][^''\"]*fake-llm(?:\.js)?[''\"]'
target: { source: file, path: summarize-diff.test.ts }
---

Code: FakeLLMProvider, the shared fake of the project, is imported from ./fake-llm.
