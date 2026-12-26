---
type: command
weight: 1
run: npm test && grep -q "rejects a percentage below 0" src/discount.test.js && grep -q "rejects a percentage above 100" src/discount.test.js
---

Code: the tests of the project pass, and both tests from the plan exist.
