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

// Levenshtein distance between two words.
function distance(a: string, b: string): number {
  let previous = Array.from({ length: b.length + 1 }, (_, index) => index);
  for (let i = 1; i <= a.length; i++) {
    const current = [i];
    for (let j = 1; j <= b.length; j++) {
      const substitution = previous[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1);
      current.push(Math.min(previous[j] + 1, current[j - 1] + 1, substitution));
    }
    previous = current;
  }
  return previous[b.length];
}

// Short words are never guessed; the second comparison covers a half-typed word.
function isNear(word: string, candidate: string): boolean {
  // Codes are dictated exactly: a near one is another service.
  if (word.length < 4 || /\d/.test(word)) return false;
  const allowed = word.length >= 8 ? 2 : 1;
  return (
    distance(word, candidate) <= allowed || distance(word, candidate.slice(0, word.length)) <= allowed
  );
}

// Every word must appear, in any order. Typos are tolerated only when nothing matches exactly.
export function filterServices(services: CatalogService[], query: string): CatalogService[] {
  const words = toSearchKey(query).split(/\s+/).filter(Boolean);
  const textOf = ({ name, category, code }: CatalogService) => toSearchKey(`${name} ${category} ${code}`);
  const exact = services.filter((service) => words.every((word) => textOf(service).includes(word)));
  if (exact.length > 0) return exact;

  return services.filter((service) => {
    const text = textOf(service);
    const candidates = text.split(/\s+/);
    return words.every(
      (word) => text.includes(word) || candidates.some((candidate) => isNear(word, candidate)),
    );
  });
}
