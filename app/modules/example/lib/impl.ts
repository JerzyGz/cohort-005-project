// Private to the example module: reachable only through ../index.ts.

export function buildGreeting(name: string): string {
  const trimmed = name.trim();
  return trimmed === "" ? "Hello, there!" : `Hello, ${trimmed}!`;
}
