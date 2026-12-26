---
name: review-code
description: Reviews changed code for bugs, naming, and missing tests.
allowed-tools: Read, Grep, Bash(git diff:*)
hooks:
  PostToolUse:
    - matcher: Edit|Write
      hooks:
        - type: command
          command: npx eslint --fix
---
Read the diff first. Then review the code one file at a time.

!`git diff main...HEAD`

1. Check behavior, then naming, then tests.
2. Quote the line for every finding.

<important>Report only problems you can point to.</important>
