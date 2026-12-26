---
name: next-best-practices
description: "Next.js App Router rules checked against the Next.js 16 docs: file conventions, Server and Client Components, async request APIs, data fetching, caching and revalidation, Server Actions, Route Handlers, metadata, images, fonts, scripts, hydration, self-hosting. Use when writing, reviewing, or upgrading Next.js code. Not for general React rules (react-best-practices) or folder structure (frontend-ui-architecture)."
---

# Next.js best practices (App Router)

Checked against the Next.js 16.5 docs in December 2026. **Read the project's `next` version in `package.json` first.**
A rule marked (16) can be wrong for an older version. When the installed version is newer, check the
[docs](https://nextjs.org/docs).

## Often wrong after an upgrade to 16

| Old habit | Now (16) |
|---|---|
| `params.slug`, `cookies().get()` | `params`, `searchParams`, `cookies()`, `headers()`, and `draftMode()` are async only: `await` them |
| `middleware.ts` | `proxy.ts` with an exported `proxy` function, Node.js runtime only. Keep `middleware` if you need the edge runtime |
| `revalidateTag('posts')` | `revalidateTag('posts', 'max')`. The one-argument form is deprecated |
| `experimental.dynamicIO`, `experimental.useCache` | Top-level `cacheComponents: true` |
| `<Image priority>` | `<Image preload>`. Add `fetchPriority="high"` separately if you need it |
| `images.domains` | `images.remotePatterns` |
| `next lint` | Removed. Run ESLint directly; `next build` no longer lints |
| Custom `webpack` config | Turbopack is the default, and `next build` fails on a `webpack` config. Migrate it, or pass `--webpack` |
| `publicRuntimeConfig` | Removed. Use environment variables |
| Parallel route slot without `default.js` | The build fails. Add `default.js` to every slot |

Details: [upgrade guide](https://nextjs.org/docs/app/guides/upgrading/version-16).

## Files and routes

- A URL exists only when a segment has a `page` or a `route` file, so you can keep other files next to them.
- `page` and `route` can't share a segment.
- `error` and `global-error` must be Client Components.
- `(group)` keeps a folder out of the URL. `_folder` keeps it out of routing. `@slot` is a parallel route.
- Every root layout renders its own `<html>` and `<body>`.
- Layouts don't receive `searchParams`. Read them in the page, or with `useSearchParams` in a Client Component.

## Server and Client Components

- Components are Server Components by default. Put `'use client'` on the smallest interactive part, not on a page or a
  layout: everything that file imports joins the client bundle.
- To put server content inside a client component, pass it as `children`.
- Props that cross the boundary must be serializable. Pass only the fields the component shows, never a whole DB record:
  every prop reaches the browser.
- Add `import 'server-only'` to modules with secrets or DB access. The build then fails if a client file imports them.
- Only `NEXT_PUBLIC_` variables reach the browser, and their values are fixed at build time.
- React context needs a Client Component. Render providers as deep in the tree as you can.

## Data

- Read data in Server Components directly from its source. Don't call your own Route Handler: it adds a round trip, and
  it fails during prerendering because no server is running.
- Start independent requests together and await them with `Promise.all`. Two `await`s in a row are a waterfall.
- `fetch` calls with the same input are deduplicated within one render. For a DB query, wrap the function in React
  `cache`.
- Wrap slow parts in `<Suspense>` so that the rest of the page shows first.

```tsx
export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const [customer, orders] = await Promise.all([getCustomer(id), getOrders(id)]);
  return <CustomerView name={customer.name} orders={orders} />;
}
```

## Caching

Find out which model the project uses before you change anything: look for `cacheComponents` in `next.config`.

**Without `cacheComponents`:** `fetch` isn't cached by default. Opt in with `cache: 'force-cache'` or
`next: { revalidate, tags }`.

**With `cacheComponents: true`:**
- Cache with the `'use cache'` directive as the first statement of an async function or component. Set the lifetime with
  `cacheLife('hours')` and the tag with `cacheTag('posts')`.
- Arguments and captured values become part of the cache key.
- Components that read uncached data, `cookies()`, `headers()`, `params`, or `searchParams` go inside `<Suspense>`.
- `'use cache'` can't go in the body of a Route Handler. Move the work to a helper function.

**After a change:**

| Call | Use it when | Where |
|---|---|---|
| `updateTag(tag)` | The user must see their own change at once | Server Actions only |
| `revalidateTag(tag, 'max')` | Stale data is fine while new data loads | Server Actions, Route Handlers |
| `revalidatePath(path)` | You have no tag | Server Actions, Route Handlers |
| `refresh()` | Only the client router must refresh. It doesn't revalidate tagged data | Server Actions |

## Server Actions

- **Treat every action as a public endpoint.** Anyone can send it a POST request. Inside each action, check who the user
  is, check that they may change this object, and validate the input with a schema.
- `redirect()` works by throwing. Call it outside `try`/`catch`, and revalidate before it.
- Show pending state and returned errors with `useActionState`.
- The request body is limited to 1 MB by default. Upload larger files directly to storage or through a Route Handler.

```ts
'use server';

export async function renameProject(id: string, formData: FormData) {
  const user = await requireUser();
  const { name } = RenameInput.parse({ name: formData.get('name') });
  await projects.renameOwnedBy(user.id, id, name); // fails if the user doesn't own it
  updateTag(`project-${id}`);
}
```

## Route Handlers

- Use them for webhooks, public APIs, and callers other than your own UI. Use Server Actions for your own forms.
- `GET` isn't cached by default.
- Verify the signature of a webhook before you use its body. Respond fast, and move slow work to a background job.

## Metadata, images, fonts, scripts

- Export `metadata` or `generateMetadata`, not both, and only from Server Components. Set `metadataBase` in the root
  layout so that relative URLs work.
- Give a `next/image` with `fill` or a responsive size a `sizes` value. Without it the browser may load a file that is too
  large.
- Write `remotePatterns` with an explicit protocol, host, and path. An omitted part allows everything.
- Load fonts with `next/font`. It serves them from your own domain. Set `subsets`.
- Load third-party scripts with `next/script`. The default strategy is `afterInteractive`. `beforeInteractive` belongs in
  the root layout, and only for scripts the whole site needs first.

## Hydration and Suspense

- Server and first client render must match. Usual causes of a mismatch: `typeof window` checks, `localStorage`, or dates
  during render, and invalid nesting such as `<div>` in `<p>`.
- Read browser values in `useEffect`. Use `suppressHydrationWarning` only for a difference you intend, such as a local
  time.
- Wrap a component that uses `useSearchParams` in `<Suspense>`. On a static page the production build fails without it,
  and development doesn't warn you.

## Self-hosting

- `output: 'standalone'` creates a minimal server in `.next/standalone`. Copy `public` and `.next/static` yourself, or
  serve them from a CDN.
- With several instances, give all of them the same `NEXT_SERVER_ACTIONS_ENCRYPTION_KEY` and build ID, and use a shared
  cache handler.
- Turn off response buffering in the reverse proxy, or streaming won't work.

## Checklist

- [ ] The rules used match the installed Next.js version.
- [ ] `'use client'` is on the smallest component that needs it, and no secret or full record crosses the boundary.
- [ ] Every Server Action checks the user, the permission, and the input.
- [ ] No request waterfall between independent requests.
- [ ] Every mutation updates the caches that show the changed data.
- [ ] `next build` passes. Some errors, such as a missing Suspense boundary, appear only there.

## Sources

Next.js docs, read in December 2026: [version 16 upgrade](https://nextjs.org/docs/app/guides/upgrading/version-16),
[Server and Client Components](https://nextjs.org/docs/app/getting-started/server-and-client-components),
[fetching data](https://nextjs.org/docs/app/getting-started/fetching-data),
[caching](https://nextjs.org/docs/app/getting-started/caching),
[caching without Cache Components](https://nextjs.org/docs/app/guides/caching-without-cache-components),
[revalidating](https://nextjs.org/docs/app/getting-started/revalidating),
[mutating data](https://nextjs.org/docs/app/getting-started/mutating-data),
[Route Handlers](https://nextjs.org/docs/app/getting-started/route-handlers),
[hydration errors](https://nextjs.org/docs/messages/react-hydration-error),
[self-hosting](https://nextjs.org/docs/app/guides/self-hosting).
