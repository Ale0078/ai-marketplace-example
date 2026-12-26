# Fastify in the onion

Fastify is the outermost ring: a delivery mechanism. Business logic must not know it exists.

## Route = thin adapter
A route does four things: validate (Zod via `fastify-type-provider-zod`), resolve tenancy (`getContext`),
call one service method, return a DTO.

```ts
// modules/widgets/routes.ts
import type { FastifyInstance } from 'fastify';
import type { ZodTypeProvider } from 'fastify-type-provider-zod';
import { Widget } from '../../contracts/widget.js';
import { getContext } from '../_shared/context.js';
import { IdParams } from '../_shared/schemas.js';

export default async function widgets(app: FastifyInstance) {
  const r = app.withTypeProvider<ZodTypeProvider>();
  const service = app.container.widgetsService; // built in the composition root

  r.get('/widgets/:id', { schema: { params: IdParams, response: { 200: Widget } } }, async (req) => {
    const ctx = await getContext(app.container, req);
    return service.get(ctx.workspaceId, req.params.id); // throws NotFoundError → global handler
  });
}
```

Here `app.container` is decorated in `app.ts` (`app.decorate('container', container)`). Build the service with explicit
dependencies, either in the container or in the plugin: `new WidgetsService(app.container.widgetsRepo, …)`. Avoid
`new WidgetsService(app.container)`, which hides what the service needs.

## Rules
- Throw domain errors from services. One `app.setErrorHandler` turns them into the project's error response. Routes don't `try/catch` to rewrite domain errors.
- Never pass `req`/`reply`/`FastifyInstance` into a service. Pass plain values (`workspaceId`, parsed body).
- Response schemas are part of the HTTP contract and also prevent leaking DB columns.
- Hooks (`onRequest`, `preHandler`) are for cross-cutting HTTP concerns (auth, rate limits), not business rules.

## Plugins and decorators as DI (background)
- `register` creates an encapsulated scope; `decorate` on a child doesn't leak to parents unless wrapped with
  `fastify-plugin`. `decorate(name, value, deps)` checks deps at boot.
- Use the DI mechanism the project already has, whether that is a container class, decorators, or a library such as
  Awilix. Don't introduce a second one.

Sources: Fastify Plugins, Fastify Decorators, marcoturi/fastify-boilerplate (see `../references.md`).
