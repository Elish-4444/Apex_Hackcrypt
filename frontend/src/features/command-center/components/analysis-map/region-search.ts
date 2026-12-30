import type { AnalysisRegion } from "./analysis-map.types";

function normalize(value: string) {
  return value.trim().toLowerCase().replace(/\s+/g, " ");
}

export function rankRegions(query: string, regions: AnalysisRegion[]) {
  const normalizedQuery = normalize(query);
  if (!normalizedQuery) return [];

  return regions
    .map((region) => {
      const name = normalize(region.name);
      const aliases = region.aliases.map(normalize);
      const score = aliases.includes(normalizedQuery)
        ? 0
        : name === normalizedQuery
          ? 1
          : aliases.some((alias) => alias.startsWith(normalizedQuery))
            ? 2
            : name.startsWith(normalizedQuery)
              ? 3
              : aliases.some((alias) => alias.includes(normalizedQuery))
                ? 4
                : name.includes(normalizedQuery)
                  ? 5
                  : Number.POSITIVE_INFINITY;

      return { region, score };
    })
    .filter(({ score }) => Number.isFinite(score))
    .sort((left, right) => left.score - right.score || left.region.name.localeCompare(right.region.name))
    .map(({ region }) => region);
}
