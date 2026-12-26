# Examples — vague vs useful

The test for every entry: **if it would be obvious to anyone reading the code — don't write it.**
A good entry is actionable "cold": the next agent reads it and KNOWS what to do, without re-investigating.
These are illustrations of the FORM — not recorded insights; don't treat them as facts about the code.

## Classic pairs (MindStudio)

| ❌ Bad | ✅ Good |
|---|---|
| "Promises can be tricky" | "`Promise.all()` in the ingest pipeline times out after 30 items — use `Promise.allSettled()` in batches of 10" |
| "be careful with async" | "Checkout-flow state always goes through Zustand (`cartStore.ts`) — the cart is shared by 3 components; local state doesn't work here" |

## One per section

**What Works**
- ❌ "Mocking helps in tests"
- ✅ "To test checkout without a payment key, pass `FakePaymentGateway` from `test/fakes.ts` to `buildApp`. No network, and the output is stable."

**What Doesn't Work**
- ❌ "Editing the shared file didn't help"
- ✅ "Changing prices in `api/src/pricing.ts` has no effect, because it only re-exports `@shop/pricing`. Change `packages/pricing/src/index.ts`."

**Codebase Patterns**
- ❌ "Events are filtered"
- ✅ "A new webhook type must be added to `HANDLED_EVENTS` (`src/webhooks.ts`). Otherwise it is acknowledged and dropped without an error."

**Tool & Library Notes**
- ❌ "Zod has type issues"
- ✅ "Two installed copies of `zod` give 'type is not assignable' errors between packages. Keep it only in the root `package.json`."

**Recurring Errors & Fixes**
- ❌ "CI failed on tests"
- ✅ "The `unit` job fails with a Docker error → the test starts a database but isn't named `*.it.test.ts`. Rename it."
