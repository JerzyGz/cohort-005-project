import { db } from "~/db";
import {
  getInstructorAnalytics as computeInstructorAnalytics,
  type AnalyticsViewer,
  type Db,
} from "./lib/instructor-analytics.server";

// ─── Instructor Analytics ───
// Every figure on the instructor analytics page, from one call. The module
// owns its database access: callers hand over who is looking, the raw search
// params and the time, never a connection.

export type {
  AnalyticsTab,
  AnalyticsViewer,
  CountryRevenueRow,
  CourseCountryRevenue,
  CourseFunnel,
  CourseProgressSummary,
  ExposedCourse,
  FunnelLesson,
  FunnelModule,
  InstructorAnalytics,
  QuizPassRate,
  RatingSummary,
  RefundExposure,
  RevenuePoint,
  RevenueSeries,
  RevenueSummary,
  StudentRevenue,
  TopBuyer,
} from "./lib/instructor-analytics.server";

/**
 * Builds the analytics reader for a database. Tests use this to run against an
 * isolated in-memory database; the app uses `getInstructorAnalytics` below.
 *
 * The reader never throws on bad params: an unknown range, tab, instructor or
 * course falls back to its default. `now` is the only clock read.
 */
export function createInstructorAnalytics(database: Db) {
  return (viewer: AnalyticsViewer, params: URLSearchParams, now: Date) =>
    computeInstructorAnalytics(database, viewer, params, now);
}

// Marked pure so a route that imports this only for its loader can still drop
// the module, and better-sqlite3 with it, from the client bundle.
/** Every figure on the instructor analytics page, read from the app's database. */
export const getInstructorAnalytics =
  /* @__PURE__ */ createInstructorAnalytics(db);
