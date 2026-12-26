---
tags: [architecture-review]
max_turns: 40
timeout_seconds: 900
allowed_tools: [Read, Glob, Grep, Bash, Agent, Skill, Write]
---

Start the architecture-review:architecture-reviewer agent to review the change in change.diff. The changed file is src/modules/score/score.ts, and the working tree already contains the change. Return its report verbatim.
