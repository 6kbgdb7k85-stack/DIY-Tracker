import { describe, expect, it, vi } from "vitest";
import {
  calculateRemainingCost,
  calculateValueFromSubComponents,
} from "../calculations";

describe("calculateRemainingCost", () => {
  it("adds costs for unowned items and remaining quantities", () => {
    const items = [
      { owned: false, cost: 12 },
      { owned: true, cost: 50 },
      { amount_required: 5, amount_owned: 2, cost: 4 },
    ];

    expect(calculateRemainingCost(items)).toBe(24);
  });

  it("returns zero for an empty list", () => {
    expect(calculateRemainingCost([])).toBe(0);
  });
});

describe("calculateValueFromSubComponents", () => {
  it("applies the formula to each sub-component field and sums the results", () => {
    const formula = vi.fn((components) =>
      components.reduce((sum, component) => sum + component.value, 0),
    );
    const items = [
      { parts: [{ value: 2 }, { value: 3 }] },
      { parts: [{ value: 7 }] },
    ];

    expect(calculateValueFromSubComponents(items, "parts", formula)).toBe(12);
    expect(formula).toHaveBeenNthCalledWith(1, items[0].parts);
    expect(formula).toHaveBeenNthCalledWith(2, items[1].parts);
  });

  it("returns zero without invoking the formula for an empty list", () => {
    const formula = vi.fn();

    expect(calculateValueFromSubComponents([], "parts", formula)).toBe(0);
    expect(formula).not.toHaveBeenCalled();
  });
});
