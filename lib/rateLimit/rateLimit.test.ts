import { describe, expect, it } from "vitest";
import { createRateLimiter } from "./index";

const limits = { perClient: 2, total: 3, windowMs: 1000 };

describe("createRateLimiter", () => {
  it("blocks a client over its limit and says how long to wait", () => {
    const check = createRateLimiter(limits);
    expect(check("a", 0)).toBe(0);
    expect(check("a", 100)).toBe(0);
    expect(check("a", 400)).toBe(600);
  });

  it("allows the client again once the window passes", () => {
    const check = createRateLimiter(limits);
    check("a", 0);
    check("a", 0);
    expect(check("a", 1000)).toBe(0);
  });

  it("caps all clients together", () => {
    const check = createRateLimiter(limits);
    check("a", 0);
    check("b", 0);
    check("c", 0);
    expect(check("d", 500)).toBe(500);
  });

  it("does not count blocked requests", () => {
    const check = createRateLimiter(limits);
    check("a", 0);
    check("a", 0);
    check("a", 0); // blocked
    expect(check("b", 0)).toBe(0);
  });
});
