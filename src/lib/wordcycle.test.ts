import { expect, it } from "vitest";
import { card, shuffled, words } from "./wordcycle";
it("offers every word of the review example exactly once, in a different order", () => {
  expect([...shuffled].sort((a, b) => a - b)).toEqual(
    words.map((_, index) => index),
  );
  expect(shuffled.map((i) => words[i]).join(" ")).not.toBe(card.example);
  expect(words.join(" ")).toBe(card.example);
});
