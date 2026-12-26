# Zod at the boundaries

## Two kinds of schemas
| Kind | Where | Ring |
|---|---|---|
| Contracts (`Order`, `Customer`, …) | A contracts folder or package, often shared with the client | Domain: no DB or HTTP specifics |
| Transport schemas (`IdParams`, `CreateOrderBody`, query params) | Next to the routes | HTTP entry |

## Rules
- **Parse, don't validate:** parse untrusted input once at the edge into a precise type, then pass that type
  inward. Services accept typed input and don't re-parse it.
- Route input goes through the route's `schema` (`fastify-type-provider-zod`) — never `Schema.parse(req.body)` by hand.
- External data that isn't HTTP (API payloads, LLM output, JSON columns read from the DB) is parsed in the adapter or
  repository that receives it, before it reaches the service.
- JSON columns: old rows may lack new fields. Make them `.nullish()` and normalise at read time.
- If the project keeps copies of a contract in several packages, a change updates every copy.
- Use `z.infer<typeof X>` for types; don't hand-write parallel interfaces.

See the `zod` skill for API details. Source: Alexis King, "Parse, don't validate" (`../references.md`).
