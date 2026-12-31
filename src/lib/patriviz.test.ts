import { expect, it } from "vitest";
import {
  serviceScale,
  comparisonMaximum,
  coverValuations,
  valuations,
  peaPositions,
  timeFraction,
  changes,
  latestValuation,
  openingBalance,
  peaValue,
} from "./patriviz";

it("reconciles the positions with the latest PEA valuation", () => {
  expect(peaValue).toBe(latestValuation.pea);
});
it("reconciles the year-end balance and signed contributions with the latest total", () => {
  const change = changes.reduce((total, entry) => total + entry.amount, 0);
  expect(openingBalance.total + change).toBe(latestValuation.total);
});

it("maps strictly increasing UTC dates from the first to the last chart point", () => {
  const start = coverValuations[0].date;
  let previous = -1;
  for (const { date, total } of coverValuations) {
    expect(new Date(date).toISOString().slice(0, 10)).toBe(date);
    const progress = timeFraction(date, start, latestValuation.date);
    expect(progress).toBeGreaterThan(previous);
    previous = progress;
    expect(total).toBeGreaterThan(0);
  }
  expect(previous).toBe(1);
  expect(timeFraction("2026-01-03", "2026-01-01", "2026-01-09")).toBe(0.25);
  expect(new Set(coverValuations.map((v) => v.total)).size).toBeGreaterThan(1);
});
it("keeps every account within the chart scale and the residual nonnegative", () => {
  for (const { pea, life, cto, total } of valuations) {
    expect(Math.min(pea, life, cto)).toBeGreaterThanOrEqual(0);
    expect(total).toBeLessThanOrEqual(comparisonMaximum);
    expect(total).toBeGreaterThanOrEqual(pea + life + cto);
    expect(Math.min(pea, life)).toBeGreaterThanOrEqual(serviceScale.min);
    expect(Math.max(pea, life)).toBeLessThanOrEqual(serviceScale.max);
  }
  for (const position of peaPositions)
    expect(position.amount).toBeGreaterThan(0);
});
