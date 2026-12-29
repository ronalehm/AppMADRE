import type { CatalogService } from "../types/catalog.types";

export const PACKAGE_SIZES = [4, 8, 12, 24] as const;

export type PackageSize = (typeof PACKAGE_SIZES)[number];

// Regular package discount, in percent.
const DISCOUNTS: Record<PackageSize, number> = { 4: 5, 8: 10, 12: 15, 24: 18 };

export function packageTotalCents(priceCents: number, sessions: PackageSize): number {
  return Math.round((priceCents * sessions * (100 - DISCOUNTS[sessions])) / 100);
}

export function formatSoles(cents: number): string {
  const amount = (cents / 100).toLocaleString("en-US", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
  return `S/ ${amount}`;
}

const toSearchKey = (value: string): string =>
  value.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase().trim();

export function filterServices(services: CatalogService[], query: string): CatalogService[] {
  const key = toSearchKey(query);
  return services.filter(({ name, category, code }) =>
    [name, category, code].some((value) => toSearchKey(value).includes(key)),
  );
}
