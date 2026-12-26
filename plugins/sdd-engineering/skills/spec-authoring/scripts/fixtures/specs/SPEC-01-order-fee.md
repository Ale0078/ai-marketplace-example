# Spec: Order fee
Spec ID: SPEC-01
Status: draft
Supersedes: none
Modules: api, web
Milestone: M1
Related: none
Approved: —

## Problem and user
A shop owner cannot see what each card payment costs them, so they cannot tell which payment methods are worth
their price.

## Goals / Non-goals
### Goals
- G1 The shop owner sees the payment fee of every order.
### Non-goals
- Backfilling the fee for orders made before this feature.

## Glossary
- **fee** — what the payment provider charges for one payment.

## User stories
- US1 As a shop owner, I want to see the fee of each order, so that I can compare payment methods by price.

## Acceptance criteria (EARS)
- AC-1 [event] (US1) WHEN a payment succeeds, the API shall store the fee as reported by the payment provider.
  Verify: test · integration — the stored order has the reported fee
- AC-2 [unwanted] (US1) IF the payment provider reports no fee, THEN the web app shall show "—" in the Fee column.
  Verify: test · unit — the cell text is "—"
- AC-3 [withdrawn] — merged into AC-1

## Edge cases
- EC-1 Fee missing in the provider response → AC-2
- EC-2 Orders made before the feature → non-goal

## Non-functional requirements
- NFR-1 [cost] The API shall read the fee without extra calls to the payment provider.
  Verify: inspection · review — no new provider call in the payment path

## Interfaces
- `GET /orders` — changed — returns the fee per order

## Inputs and provenance
| Input | Comes from | Produced by | Trust | Notes |
|-------|------------|-------------|-------|-------|
| Payment result | webhook | payment provider | untrusted | |
| Design: fee column | text in the brief | user | trusted | |

## Untrusted inputs
- Payment result — a malformed or negative fee — validated as a non-negative number, otherwise treated as unknown (AC-2)

## Traceability
| Source | Acceptance criteria | Edge cases | Verify methods |
|--------|---------------------|------------|----------------|
| US1 | AC-1, AC-2 | EC-1 | test |
| NFR-1 | NFR-1 | — | inspection |

## Decisions
- D1 Show an unknown fee as "—" → accepted — user, 2026-12-05

## Open questions
None
