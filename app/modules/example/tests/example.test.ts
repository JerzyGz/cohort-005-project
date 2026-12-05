import { describe, it, expect } from "vitest";
import { greet } from "../index";

describe("greet", () => {
  it("greets by name", () => {
    expect(greet("  Ada ")).toBe("Hello, Ada!");
  });

  it("falls back for a blank name", () => {
    expect(greet("   ")).toBe("Hello, there!");
  });
});
