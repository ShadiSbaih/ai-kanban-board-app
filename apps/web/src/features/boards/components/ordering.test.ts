import { expect, it } from "vitest";
import { positionForIndex } from "./KanbanBoard";
it("places a filtered drag among all siblings including hidden ones", () => {
  expect(
    positionForIndex(
      [{ position: 1000 }, { position: 2000 }, { position: 3000 }],
      2,
    ),
  ).toBe(2500);
});
it("supports empty columns and positions at either end", () => {
  expect(positionForIndex([], 0)).toBe(1000);
  expect(positionForIndex([{ position: 1000 }], 0)).toBe(500);
  expect(positionForIndex([{ position: 1000 }], 1)).toBe(2000);
});
