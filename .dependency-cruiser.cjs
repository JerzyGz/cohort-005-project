// @ts-check
// Deep-module enforcement for dependency-cruiser.
//
// Each package under the packages root is a DEEP MODULE: a lot of behaviour
// behind a small interface. A package's PUBLIC SURFACE is its ENTRY POINTS:
// the files at the package root. Implementation lives in SUBFOLDERS and is
// private (by convention `lib/` for implementation and `tests/` for tests,
// though any subfolder is private). A package may expose several small entry
// points (index.ts, client.ts, server.ts, …); prefer that over one giant
// barrel index.
//
// The only things you should ever need to edit here are PACKAGES_ROOT and
// ROUTES_STILL_IMPORTING_DB (which only ever shrinks).
//
// CÓMO LEER UNA REGLA
// Cada regla se lee con la misma plantilla:
//
//   Prohibido que un archivo [importer] importe un archivo [imported].
//
// `importer` es quien escribe el `import` (dependency-cruiser lo llama `from`).
// `imported` es el archivo al que resuelve ese `import` (lo llama `to`).
// Dentro de un selector, `path` es "que está en X" y `pathNot` es "fuera de X"
// o "excepto X".
//
// Un selector cuyo nombre dice "same module" usa `$1`: el nombre del módulo
// capturado por el selector de `importer`. Solo funciona junto a un `importer`
// que capture ese nombre (los que terminan en `Captured`).

/** Where packages live. One immediate child dir per package (flat, no nesting). */
const PACKAGES_ROOT = "app/modules";

// --- Patterns: rutas como regex (no need to edit) ----------------------------
const R = PACKAGES_ROOT;

/** Cualquier archivo dentro de algún módulo. */
const IN_ANY_MODULE = `^${R}/`;
/** Lo mismo, capturando el nombre del módulo como `$1`. */
const IN_A_MODULE_CAPTURED = `^${R}/([^/]+)/`;
/**
 * Lo privado de un módulo: cualquier archivo dentro de una subcarpeta suya.
 * Los archivos raíz (los entry points) NO coinciden: siguen siendo públicos.
 */
const IN_A_MODULE_SUBFOLDER = `^${R}/[^/]+/[^/]+/`;
/** La carpeta `tests/` de cualquier módulo. */
const IN_MODULE_TESTS = `^${R}/[^/]+/tests/`;
/** Lo mismo, capturando el nombre del módulo como `$1`. */
const IN_MODULE_TESTS_CAPTURED = `^${R}/([^/]+)/tests/`;
/** El mismo módulo que capturó el importer. */
const IN_SAME_MODULE = `^${R}/$1/`;
/** La carpeta `tests/` del mismo módulo que capturó el importer. */
const IN_SAME_MODULE_TESTS = `^${R}/$1/tests/`;

/** Cualquier ruta de React Router. */
const IN_ROUTES = `^app/routes/`;
/** La conexión a la base de datos (`~/db`). `app/db/schema.ts` no cuenta. */
const DB_CONNECTION = `^app/db/index\\.ts$`;

/**
 * Rutas que todavía importan `~/db` directamente, de antes de que existiera la
 * regla. Esta lista solo se achica: cuando una ruta mueve su acceso a la base
 * de datos a un módulo, sácala de aquí. Nunca agregues una ruta nueva.
 */
const ROUTES_STILL_IMPORTING_DB = [
  "admin.categories.tsx",
  "admin.courses.tsx",
  "admin.refunds.tsx",
  "admin.users.tsx",
  "api.video-tracking.ts",
  "courses.$slug.$moduleId.tsx",
  "courses.$slug.lessons.$lessonId.tsx",
  "courses.$slug.purchase.tsx",
  "courses.$slug.refund.ts",
  "courses.$slug.tsx",
  "courses.$slug.welcome.tsx",
  "courses.tsx",
  "dashboard.tsx",
  "home.tsx",
  "instructor.$courseId.lessons.$lessonId.quiz.tsx",
  "instructor.$courseId.lessons.$lessonId.tsx",
  "instructor.$courseId.modules.$moduleId.tsx",
  "instructor.$courseId.students.tsx",
  "instructor.$courseId.tsx",
  "instructor.new.tsx",
  "instructor.questions.tsx",
  "instructor.tsx",
  "layout.app.tsx",
  "login.tsx",
  "redeem.$code.tsx",
  "saved.tsx",
  "settings.tsx",
  "signup.tsx",
  "team.tsx",
];
/** Un nombre de archivo como regex literal (escapa `.` y `$`). */
const exactly = (/** @type {string} */ file) =>
  `^app/routes/${file.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}$`;

// --- Selectors: a quién apunta cada lado de una regla ------------------------

/** Cualquier archivo. */
const anyFile = {};
/** Fuera de los módulos: rutas, `app/lib`, componentes, etc. */
const outsideModules = { pathNot: IN_ANY_MODULE };
/** Dentro de un módulo (`$1`), excepto sus tests. */
const moduleCodeCaptured = {
  path: IN_A_MODULE_CAPTURED,
  pathNot: IN_MODULE_TESTS,
};
/** En la carpeta `tests/` de un módulo (`$1`). */
const moduleTestsCaptured = { path: IN_MODULE_TESTS_CAPTURED };
/** Fuera de cualquier carpeta `tests/` de módulo. */
const outsideModuleTests = { pathNot: IN_MODULE_TESTS };

/** En una subcarpeta de cualquier módulo. */
const anyModuleInternals = { path: IN_A_MODULE_SUBFOLDER };
/** En una subcarpeta de un módulo, excepto el mismo módulo (`$1`). */
const otherModuleInternals = {
  path: IN_A_MODULE_SUBFOLDER,
  pathNot: IN_SAME_MODULE,
};
/** En una subcarpeta de un módulo, excepto la carpeta `tests/` del mismo módulo (`$1`). */
const internalsExceptSameModuleTests = {
  path: IN_A_MODULE_SUBFOLDER,
  pathNot: IN_SAME_MODULE_TESTS,
};
/** En la carpeta `tests/` de cualquier módulo. */
const anyModuleTests = { path: IN_MODULE_TESTS };
/** Un archivo que, siguiendo sus imports, vuelve al importer. */
const partOfACycle = { circular: true };

/** Una ruta, excepto las que están en ROUTES_STILL_IMPORTING_DB. */
const routesExceptLegacy = {
  path: IN_ROUTES,
  pathNot: ROUTES_STILL_IMPORTING_DB.map(exactly),
};
/** La conexión a la base de datos. */
const dbConnection = { path: DB_CONNECTION };

// --- Helper ------------------------------------------------------------------

/**
 * Prohibido que un archivo `importer` importe un archivo `imported`.
 * Builds a dependency-cruiser forbidden rule; `why` is what the error shows.
 *
 * @param {string} name
 * @param {{ importer: object, imported: object, why: string }} rule
 * @returns {import('dependency-cruiser').IForbiddenRuleType}
 */
function forbid(name, { importer, imported, why }) {
  return { name, severity: "error", comment: why, from: importer, to: imported };
}

/** @type {import('dependency-cruiser').IConfiguration} */
module.exports = {
  forbidden: [
    // Prohibido que un archivo que está fuera de los módulos importe un archivo
    // que está en una subcarpeta de cualquier módulo.
    //
    //   ❌ app/routes/x.tsx → app/modules/foo/lib/impl.ts
    //   ✅ app/routes/x.tsx → app/modules/foo/index.ts
    forbid("entrypoint-boundary-from-app", {
      importer: outsideModules,
      imported: anyModuleInternals,
      why: "App/root code may import a package's entry points (its root files), but nothing inside its subfolders.",
    }),

    // Prohibido que un archivo que está en un módulo, excepto sus tests,
    // importe un archivo que está en una subcarpeta de un módulo, excepto el
    // suyo propio. (Los tests los cubre la regla siguiente.)
    //
    //   ❌ app/modules/bar/index.ts → app/modules/foo/lib/impl.ts
    //   ✅ app/modules/foo/index.ts → app/modules/foo/lib/impl.ts
    forbid("entrypoint-boundary-across-packages", {
      importer: moduleCodeCaptured,
      imported: otherModuleInternals,
      why: "A package's own files import each other freely, but may reach OTHER packages only through their entry points, never their internals.",
    }),

    // Prohibido que un archivo que está en la carpeta tests/ de un módulo
    // importe un archivo que está en una subcarpeta de cualquier módulo,
    // excepto la carpeta tests/ de su mismo módulo.
    //
    //   ❌ app/modules/foo/tests/a.test.ts → app/modules/foo/lib/impl.ts
    //   ✅ app/modules/foo/tests/a.test.ts → app/modules/foo/index.ts
    //   ✅ app/modules/foo/tests/a.test.ts → app/modules/foo/tests/fixtures.ts
    forbid("tests-through-entrypoints", {
      importer: moduleTestsCaptured,
      imported: internalsExceptSameModuleTests,
      why: "A package's tests exercise it through its entry points like everyone else: they may import any package's entry points and their own tests/ fixtures, but never any package's internals, not even their own.",
    }),

    // Prohibido que un archivo que está fuera de cualquier carpeta tests/
    // importe un archivo que está en la carpeta tests/ de un módulo.
    //
    //   ❌ app/routes/x.tsx        → app/modules/foo/tests/fixtures.ts
    //   ❌ app/modules/foo/index.ts → app/modules/foo/tests/fixtures.ts
    forbid("tests-folder-is-private", {
      importer: outsideModuleTests,
      imported: anyModuleTests,
      why: "A package's tests/ folder is reachable only from tests: nothing else may import fixtures.",
    }),

    // Prohibido que cualquier archivo importe un archivo que, siguiendo sus
    // propios imports, termina volviendo al primero.
    //
    //   ❌ a.ts → b.ts → a.ts
    forbid("no-circular", {
      importer: anyFile,
      imported: partOfACycle,
      why: "No dependency cycles. Scope the importer to IN_ANY_MODULE if you want to allow cycles outside packages.",
    }),

    // Prohibido que una ruta, excepto las de ROUTES_STILL_IMPORTING_DB, importe
    // la conexión a la base de datos. La ruta llama a un módulo, y el módulo
    // consulta la base de datos.
    //
    //   ❌ app/routes/instructor.analytics.tsx → app/db/index.ts
    //   ✅ app/routes/instructor.analytics.tsx → app/modules/instructor-analytics/index.server.ts
    //   ✅ app/routes/x.tsx                    → app/db/schema.ts
    forbid("routes-do-not-query-db", {
      importer: routesExceptLegacy,
      imported: dbConnection,
      why: "Routes don't query the database: move the query into a module under app/modules and call its entry point. Only routes listed in ROUTES_STILL_IMPORTING_DB may still import ~/db.",
    }),

    // --- Layering (optional, off by default) ----------------------------------
    // Interface-hiding controls HOW you import (through the entry points).
    // Layering controls WHICH packages may depend on which. Add your own rules
    // here, e.g.:
    //
    // Prohibido que un archivo del módulo ui importe un archivo del módulo billing.
    // forbid("ui-may-not-depend-on-billing", {
    //   importer: { path: `^${R}/ui/` },
    //   imported: { path: `^${R}/billing/` },
    //   why: "UI must not depend on billing.",
    // }),
  ],
  options: {
    doNotFollow: { path: "node_modules" },
    tsConfig: { fileName: "tsconfig.json" },
    enhancedResolveOptions: {
      extensions: [".ts", ".tsx", ".js", ".jsx", ".json"],
    },
  },
};
