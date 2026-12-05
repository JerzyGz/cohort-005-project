# Coding standards

## Fail with a thrown response, not a return value

A loader or an action that cannot continue throws. It does not return an
error shape for the component to unpack.

```ts
if (!course) throw data("Course not found", { status: 404 });
```

The route then has one success path. A returned error shape gives every
component a second path to forget about.

## Routes do not query the database

A loader or an action hands the request to a module and returns what the
module gives back. The query lives in the module, behind its entry point.

```ts
export async function loader({ request, url }: Route.LoaderArgs) {
  const viewer = await requireInstructorOrAdmin(request);
  return getInstructorAnalytics(viewer, url.searchParams, new Date());
}
```

A query inline in a route can only be tested by rendering the route. The
same query inside a module is tested by calling one function.

`npm run lint:boundaries` blocks a new `~/db` import in a route, but the
routes in `ROUTES_STILL_IMPORTING_DB` (`.dependency-cruiser.cjs`) still pass
it. Do not add a query to one of those routes; move it into a module instead.
Never add a route to that list. A change that removes a route's last `~/db`
import also removes the route from the list.

## Parse untrusted input with a schema

Form data, search parameters and request bodies get a zod schema before the
values reach any query. Do not read `formData.get("x") as string`. The cast
is a lie the type checker believes.

## Do not write `any`, and do not write `!`

Both switch the type checker off at the exact point you are least sure. If a
value can be missing, narrow it with a check. If you cannot name the type,
the shape is wrong — fix the shape.

## Let the code explain itself

Name and extract until a comment is unnecessary. A comment earns its place
only for a _why_ the code cannot express: a constraint, a decision, a link to
the ADR behind it. A comment that restates _what_ the code does goes stale the
first time the code changes.

## Arrange tests through the module under test

Test setup calls the module's own functions. When the function you need does
not exist, add it to the module rather than inserting rows directly, so a
change to how the module stores its data leaves its tests alone.
