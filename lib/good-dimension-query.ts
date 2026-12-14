import type { DimensionQueryParams } from "@/lib/supabase";
import type { SortState } from "@/lib/table-utils";

/** 好维度推荐页的默认排序：推荐号倒序。 */
export const GOOD_DIMENSION_DEFAULT_SORT: SortState = {
  key: "tuijian_num",
  direction: "desc",
};

/** 查询构造器中本功能使用的最小链式接口，便于独立验证查询契约。 */
export interface GoodDimensionQuery {
  not(column: string, operator: string, value: unknown): this;
  ilike(column: string, pattern: string): this;
  gte(column: string, value: string | number): this;
  lt(column: string, value: string | number): this;
  gt(column: string, value: number): this;
  lte(column: string, value: string | number): this;
  eq(column: string, value: string | number | boolean): this;
  order(column: string, options: { ascending: boolean; nullsFirst?: boolean }): this;
  range(from: number, to: number): this;
}

/**
 * 将统一的筛选、排序和分页参数应用到好维度日表查询。
 * 默认展示全部维度；同推荐号时按维度名升序保证分页稳定。
 */
export function applyGoodDimensionQuery<T extends GoodDimensionQuery>(
  query: T,
  params: DimensionQueryParams
): T {
  const { page, pageSize, sortField, sortDirection, filters } = params;

  if (filters.dimension.trim()) {
    query = query.ilike("dimension", `%${filters.dimension.trim()}%`);
  }

  if (filters.createdate) {
    const nextDay = new Date(`${filters.createdate}T00:00:00Z`);
    nextDay.setUTCDate(nextDay.getUTCDate() + 1);
    query = query
      .gte("createdate", filters.createdate)
      .lt("createdate", nextDay.toISOString().slice(0, 10));
  }

  const numberFields = [
    "max_step",
    "current_distance",
    "tuijian_num",
  ] as const;

  for (const field of numberFields) {
    const filter = filters[field];
    if (filter.operator === "range") {
      if (filter.min !== null) query = query.gte(field, filter.min);
      if (filter.max !== null) query = query.lte(field, filter.max);
      continue;
    }

    if (filter.value === null) continue;
    switch (filter.operator) {
      case ">":
        query = query.gt(field, filter.value);
        break;
      case ">=":
        query = query.gte(field, filter.value);
        break;
      case "=":
        query = query.eq(field, filter.value);
        break;
      case "<=":
        query = query.lte(field, filter.value);
        break;
      case "<":
        query = query.lt(field, filter.value);
        break;
    }
  }

  query = query.order(sortField, {
    ascending: sortDirection === "asc",
    ...(sortField === "tuijian_num" ? { nullsFirst: false } : {}),
  });
  if (sortField !== "dimension") {
    query = query.order("dimension", { ascending: true });
  }
  if (sortField !== "createdate") {
    query = query.order("createdate", { ascending: false });
  }

  const start = (page - 1) * pageSize;
  return query.range(start, start + pageSize - 1);
}
