# Design review checklist

Use it in discovery, on every design source: text, images in `designs/<slug>/`, and the current UI in code. Each "no"
becomes a design gap (G#), a corner case (E#), a question (Q#), or a UX proposal (UX#). Do not invent the answer.

## 1. Inventory
- [ ] Every screen, dialog, drawer, and popover the feature needs is shown or described.
- [ ] Every entry point is known: navigation item, button, deep link, command palette, API or CLI.
- [ ] Every exit is known: success, cancel, close, back, navigate away mid-action.

## 2. States (per screen or component)
| State | Ask |
|-------|-----|
| Loading | What shows while data loads? Skeleton or spinner? Is the layout stable? |
| Empty | First use vs "filtered to nothing" vs "nothing exists yet": different texts and calls to action? |
| Error | Which errors can the user fix (validation, missing setting), and which can they only retry (network, external service)? Is there a retry? |
| Partial | Some items failed or are still running: what shows? (e.g. one upload failed, the others are done) |
| Stale | Data changed elsewhere (another tab, a background run): refresh, invalidate, or mark as stale? |
| Disabled | Why is an action disabled, and does the UI say why? |
| Unknown or null values | a `null` price, a missing author, a deleted record: shown as `—`, never as `0` or `$0.00`. |
| Long content | Long titles, paths, many results: truncate, wrap, scroll, paginate? |
| Many items | Behaviour at 0, 1, typical, and the largest realistic count. |
| Permissions or scope | Data from another account or tenant must never show. |

## 3. Flows
- [ ] Undo or confirmation for destructive actions (delete, overwrite).
- [ ] Double submit and repeated clicks while a request is in flight.
- [ ] Long-running work (imports, exports, background jobs): progress, cancel, what survives a page reload.
- [ ] Refresh and deep links restore the same view (filters, selected tab).
- [ ] Concurrency: the same action started twice, a background job finishing while the user edits.

## 4. Consistency with the current product
- [ ] Reuses the project's existing UI components instead of new look-alikes. Note known limits of those components.
- [ ] Wording matches the existing UI. If the project has translation files, new strings go there.
- [ ] Matches existing patterns for the same thing elsewhere (status icons, tables, filters, number
  formats).
- [ ] Does not contradict a decision in an architecture decision record or an `INSIGHTS.md` entry, if the project keeps them.

## 5. Accessibility and i18n
- [ ] Keyboard path for every action; visible focus; focus returns after a dialog closes.
- [ ] Every control has a label; icons are not the only signal; colour is not the only signal (severity, status).
- [ ] If the project is localized, every user-visible string comes from its translation files; numbers, dates, and currency are formatted by locale.

## 6. UX improvement prompts
Look for: fewer steps to the main outcome; sensible defaults; inline errors next to the cause, with a retry; optimistic
updates where safe; guidance in empty states; showing cost or time before an expensive action; consistency with the
closest existing screen. Write each as UX# with benefit, cost, and whether it changes scope.
