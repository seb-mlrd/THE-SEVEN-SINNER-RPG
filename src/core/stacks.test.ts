import { describe, expect, it } from "vitest";
import { addStack, takeStack } from "./stacks";
import type { ItemStack } from "./types";

describe("stacks", () => {
  it("fusionne les piles d'un même objet et retire proprement", () => {
    const list: ItemStack[] = [];
    addStack(list, "a", 2);
    addStack(list, "a", 3);
    addStack(list, "b", 1);
    expect(list).toEqual([{ itemId: "a", qty: 5 }, { itemId: "b", qty: 1 }]);
    expect(takeStack(list, "a", 6)).toBe(false);
    expect(takeStack(list, "a", 5)).toBe(true);
    expect(takeStack(list, "c", 1)).toBe(false);
    expect(list).toEqual([{ itemId: "b", qty: 1 }]);
  });
});
