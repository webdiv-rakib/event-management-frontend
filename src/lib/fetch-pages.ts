import type { PaginationMeta } from "@/types";

export const API_MAX_LIMIT = 100;
const MAX_PAGES = 20;

/** Loads every page of a list endpoint (100 rows a page, 2,000 rows at most). */
export async function fetchAllPages<T>(
  load: (page: number, limit: number) => Promise<{
    rows: T[];
    meta?: Pick<PaginationMeta, "totalPages">;
  }>
): Promise<T[]> {
  const rows: T[] = [];
  for (let page = 1; page <= MAX_PAGES; page += 1) {
    const result = await load(page, API_MAX_LIMIT);
    rows.push(...result.rows);
    if (page >= (result.meta?.totalPages ?? 1)) break;
  }
  return rows;
}

/** Like Promise.all(items.map(fn)), with at most `size` requests at a time. */
export async function mapInBatches<T, R>(
  items: T[],
  fn: (item: T) => Promise<R>,
  size = 5
): Promise<R[]> {
  const results: R[] = [];
  for (let i = 0; i < items.length; i += size) {
    results.push(...(await Promise.all(items.slice(i, i + size).map(fn))));
  }
  return results;
}
