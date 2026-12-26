# Examples — bad → good

## 1. Query in a route

❌ Bad
```ts
import { and, eq } from 'drizzle-orm';
import * as t from '../../db/schema.js';

r.get('/customers/:id/orders', { schema: { params: IdParams } }, async (req) => {
  const ctx = await getContext(app.container, req);
  const rows = await app.container.db.select().from(t.orders)
    .where(and(eq(t.orders.workspaceId, ctx.workspaceId), eq(t.orders.customerId, req.params.id)));
  return rows.map((r) => ({ ...r, status: deriveOrderStatus(r) })); // business rule in HTTP layer
});
```

✅ Good
```ts
// routes.ts
r.get('/customers/:id/orders', { schema: { params: IdParams, response: { 200: z.array(OrderSummary) } } }, async (req) => {
  const ctx = await getContext(app.container, req);
  return ordersService.list(ctx.workspaceId, req.params.id);
});

// service.ts
export class OrdersService {
  constructor(private orders: OrdersStore) {}
  async list(workspaceId: string, customerId: string): Promise<OrderSummary[]> {
    const orders = await this.orders.listByCustomer(workspaceId, customerId);
    return orders.map((order) => ({ ...order, status: deriveOrderStatus(order) })); // pure domain fn
  }
}

// repository.ts implements OrdersStore with Drizzle; Container wires it.
```

## 2. Service as service-locator

❌ Bad
```ts
export class InvoicesService {
  private repo: InvoicesRepository;
  constructor(private container: Container) {
    this.repo = new InvoicesRepository(container.db); // concrete + DB handle in application ring
  }
}
```

✅ Good
```ts
// modules/invoices/types.ts
export interface InvoicesStore { list(ws: string): Promise<Invoice[]>; /* … */ }

// modules/invoices/service.ts
export class InvoicesService {
  constructor(private invoices: InvoicesStore, private mailer: Mailer) {}
}

// container.ts
get invoicesService(): InvoicesService {
  return (this._invoicesService ??= new InvoicesService(this.invoicesRepo, this.mailer));
}
```

## 3. New external system

✅ Good — adding a "Slack notifier"
1. `ports/notifier.ts`: `export interface Notifier { send(channel: string, text: string): Promise<void> }`
2. `adapters/notifier/slack.ts`: `export class SlackNotifier implements Notifier { … }`
3. `adapters/notifier/fake.ts`: `export class FakeNotifier implements Notifier { sent: … }`
4. `container.ts`: an optional `notifier` override for tests; a lazy getter that reads the token from the secrets
   provider and fails with a clear config error if it is missing.
5. Service receives `Notifier` in its constructor; the test uses `FakeNotifier`.

## 4. Leaking rows

❌ `async get(): Promise<InvoiceRow>` in a service, or `import type { InvoiceRow } from '../../db/rows.js'` in a route.
✅ Repository returns `Invoice` (contract type) via `toInvoiceDto(row)`; `InvoiceRow` stays inside infrastructure.

## 5. Transaction in the wrong ring

❌ `await app.container.db.transaction(async (tx) => { … })` inside a route or service.
✅ `invoicesRepo.updateWithVersion(ws, id, patch)` opens the transaction internally, or a unit-of-work port
(see `references/drizzle.md`).
