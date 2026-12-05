import { buildGreeting } from "./lib/impl";

// ─── Example ───
// A copy-me template for a deep module. This root file is an entry point:
// the only way in from outside. Everything under lib/ is private.

/** Greets someone by name; blank names get a generic greeting. */
export function greet(name: string): string {
  return buildGreeting(name);
}
