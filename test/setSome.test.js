import { describe, expect, it } from "vitest";
import "../js/core.js";

describe("Set.prototype.some", () => {
  it("calls the predicate with the item, key, set, and thisArg", () => {
    const set = new Set(["first", "second"]);
    expect(
      set.some(
        function (item, key, currentSet) {
          expect(key).toBe(item);
          expect(currentSet).toBe(set);
          return item === this.expected;
        },
        { expected: "second" },
      ),
    ).toBe(true);
  });

  it("returns false when no item matches", () => {
    expect(new Set([1, 2, 3]).some((item) => item > 3)).toBe(false);
  });

  it("rejects a non-function predicate", () => {
    expect(() => new Set().some(null)).toThrow(TypeError);
  });
});
