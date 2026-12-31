// Monthly valuations from the public Patriviz demo, in euros.
export const valuations = [
  { date: "2026-01-02", total: 289950, pea: 71900, life: 114600, cto: 43900 },
  { date: "2026-02-02", total: 294450, pea: 72700, life: 116300, cto: 44800 },
  { date: "2026-03-02", total: 301800, pea: 74200, life: 119400, cto: 46000 },
  { date: "2026-04-01", total: 303150, pea: 73800, life: 121100, cto: 45400 },
  { date: "2026-05-04", total: 312400, pea: 76400, life: 123600, cto: 47200 },
  { date: "2026-06-01", total: 321050, pea: 78100, life: 126200, cto: 48600 },
  { date: "2026-07-12", total: 331500, pea: 79850, life: 128450, cto: 50300 },
] as const;

export const peaPositions = [
  { label: "ETF MSCI World", amount: 51850, color: "#2b6c59" },
  { label: "ETF Europe", amount: 18000, color: "#679782" },
  { label: "Liquidités", amount: 10000, color: "#b49158" },
];
export const peaValue = peaPositions.reduce(
  (sum, item) => sum + item.amount,
  0,
);

export const firstValuation = valuations[0];
export const latestValuation = valuations[valuations.length - 1];
export const openingBalance = { date: "2025-12-31", total: 284800 } as const;
// The dashboard cover shows a longer period than the case study's comparator.
export const coverValuations = [
  { date: "2025-08-01", total: 265350 },
  { date: "2025-09-01", total: 273400 },
  { date: "2025-10-01", total: 278450 },
  { date: "2025-11-03", total: 285300 },
  openingBalance,
  ...valuations,
] as const;
// Amounts from the fictional breakdown in the public demo.
export const netDeposits = {
  short: "Apports",
  label: "Apports nets",
  amount: 30000,
};
export const changes = [
  netDeposits,
  { short: "Marché", label: "Effet de marché", amount: 13500 },
  { short: "Revenus", label: "Revenus", amount: 3685 },
  { short: "Frais", label: "Frais", amount: -485 },
];

export const valuationDate = new Intl.DateTimeFormat("fr-FR", {
  dateStyle: "long",
  timeZone: "UTC",
});
export const valuationMonth = new Intl.DateTimeFormat("fr-FR", {
  month: "long",
  year: "numeric",
  timeZone: "UTC",
});
export const valuationPeriod = valuationMonth.formatRange(
  Date.parse(firstValuation.date),
  Date.parse(latestValuation.date),
);

export const euros = new Intl.NumberFormat("fr-FR", {
  style: "currency",
  currency: "EUR",
  maximumFractionDigits: 0,
});
export const signedEuros = new Intl.NumberFormat("fr-FR", {
  style: "currency",
  currency: "EUR",
  maximumFractionDigits: 0,
  signDisplay: "always",
});
export const serviceScale = { min: 60000, max: 140000 } as const;
export const comparisonMaximum = 350000;

export function timeFraction(date: string, start: string, end: string) {
  return (
    (Date.parse(date) - Date.parse(start)) /
    (Date.parse(end) - Date.parse(start))
  );
}
