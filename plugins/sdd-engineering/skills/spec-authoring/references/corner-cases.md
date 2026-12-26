# Corner cases

Cases that specs often miss. Check each one that applies to the feature. Each relevant case becomes an EC-n mapped to an
AC, a non-goal, or an open question.

Then add the cases of the project's own domain. Look for them in its `CLAUDE.md`, `INSIGHTS.md`, earlier specs, and bug
reports, and check the current code before you cite one.

## Data and persistence
- Nothing, one item, a typical number, and the largest realistic number of items.
- Existing records when the feature ships: backfill, a default at read time, or "shows `—` for old data"?
- Unknown is not zero: a missing price shows as `—`, never `$0.00`. What does a sum over partly unknown values show?
- Deletion: what happens to dependent data? Can it be undone?
- Two users or two tabs change the same record at once: who wins, and does the other one find out?
- Data of another account must not show, link, or count.
- Seed or demo data must not overwrite what the user changed.

## Long-running work
- Every state has a defined look: waiting, running, done, failed, cancelled.
- The same job started twice, cancelled halfway, or still running when the browser closes.
- Partial results: some parts succeeded and others failed.
- Results that arrive after the thing they belong to was changed or deleted.

## External services
- Timeout, 5xx, rate limit, expired or missing credentials.
- The service answers with an unexpected shape or an empty result.
- The remote object was renamed, moved, or deleted after we stored a reference to it.
- A webhook arrives twice, late, or out of order.

## LLM features
- Timeout, provider error, rate limit, missing API key.
- Output that fails the schema: malformed JSON, missing fields, too many items.
- Input over the token budget: chunk, truncate with a notice, or refuse?
- The model or its settings change between runs: old results keep the values they were made with.
- The output itself is untrusted: see `untrusted-inputs.md`.

## Cross-module
- A contract used in several places: does the change reach every consumer and every copy?
- Older clients, integrations, or CLI versions that still use the old response shape.
- An error at any hop needs a defined outcome that the user can see.

## UI
- Long titles and names, very small and very large numbers, right-to-left or longer translated text.
- Popovers and menus inside scrolling or clipped containers.
- Refresh, back, and a shared link restore the same view.
- Time zones: which one does a date use, and does "today" mean the same on the server?
