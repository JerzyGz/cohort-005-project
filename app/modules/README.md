# Modules

Every folder under `app/modules/` is a **deep module**: a lot of behaviour behind a small interface. Its public surface is its **entry points**, the files at the module root. Everything in a subfolder is private.

```
app/modules/
  <name>/
    index.ts         ← an entry point (public). Import this from outside.
    index.server.ts  ← another entry point. A module may expose several.
    lib/             ← implementation: hidden from outside, free to import each other.
    tests/           ← tests and fixtures (a subfolder, so private).
```

Copy `app/modules/example/` to start a new one. Modules are flat: one tier under `app/modules/`, and a module never contains another module.

**No barrel files.** Don't funnel a module through one `index.ts` that re-exports a whole subtree. Expose several small entry points (`index.ts`, `client.ts`, `index.server.ts`) and keep implementation in `lib/`. Adding an entry point is just adding a root file.

## The rules

Enforced by dependency-cruiser (`.dependency-cruiser.cjs`). Run them with:

```
npm run lint:boundaries
```

**Entry-point boundary.** Code outside a module (routes, `app/lib`, another module) may import only that module's root files, never anything in its subfolders.

**Intra-module freedom.** A module's own files import each other freely, `lib/` included.

**Tests through the entry points.** Files under `<module>/tests/` may import any module's entry points and their own `tests/` fixtures, but never any module's subfolder internals, not even their own. When a test needs to swap a dependency such as the database, the module exposes that seam on an entry point (see `createInstructorAnalytics` in `instructor-analytics/index.server.ts`).

**No cycles.** No dependency cycles anywhere in `app/`.

**Routes don't query the database.** A route may not import `~/db` (`app/db/index.ts`); it calls a module's entry point, and the module owns the queries. Importing `~/db/schema` for enums and types is fine. Routes that predate the rule are listed in `ROUTES_STILL_IMPORTING_DB` in `.dependency-cruiser.cjs`. That list only shrinks: when you move a route's queries into a module, remove the route from it. Never add one.
