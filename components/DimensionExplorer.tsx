"use client";

import { useEffect, useState } from "react";
import DimensionFilters from "@/components/DimensionFilters";
import DimensionPagination from "@/components/DimensionPagination";
import DimensionTable from "@/components/DimensionTable";
import type { Kl8DimensionStep } from "@/lib/supabase";
import {
  type FilterState,
  type PaginationState,
  type SortState,
  buildDimensionQueryString,
  createDefaultFilter,
  DEFAULT_PAGINATION,
  DEFAULT_SORT,
} from "@/lib/table-utils";

/** API 返回的分页数据结构 */
type DimensionApiResponse = {
  rows: Kl8DimensionStep[];
  total: number;
  page: number;
  pageSize: number;
};

type DimensionExplorerProps = {
  /** 页面标题 */
  title: string;
  /** 数据来源表名 */
  sourceLabel: string;
  /** 列表 API 地址 */
  apiEndpoint: string;
  /** 最近有数据日期 API 地址 */
  maxCreatedateEndpoint: string;
  /** 默认排序；不传时按维度名升序 */
  defaultSort?: SortState;
};

/**
 * 维度推荐页面的共享实现：最近日期初始化、服务端筛选、排序和分页。
 * 原单号推荐与好维度推荐只通过 props 提供不同数据源和默认排序。
 */
export default function DimensionExplorer({
  title,
  sourceLabel,
  apiEndpoint,
  maxCreatedateEndpoint,
  defaultSort = DEFAULT_SORT,
}: DimensionExplorerProps) {
  const [rows, setRows] = useState<Kl8DimensionStep[]>([]);
  const [total, setTotal] = useState(0);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [initialized, setInitialized] = useState(false);
  const [maxCreatedate, setMaxCreatedate] = useState<string | null>(null);
  const [filters, setFilters] = useState<FilterState>(createDefaultFilter());
  const [sort, setSort] = useState<SortState>(defaultSort);
  const [pagination, setPagination] =
    useState<PaginationState>(DEFAULT_PAGINATION);

  function handleFiltersChange(nextFilters: FilterState) {
    setFilters(nextFilters);
    setPagination((prev) => ({ ...prev, currentPage: 1 }));
  }

  function handleSortChange(nextSort: SortState) {
    setSort(nextSort);
  }

  function handlePageChange(page: number) {
    setPagination((prev) => ({ ...prev, currentPage: page }));
  }

  function handlePageSizeChange(pageSize: 10 | 25 | 50 | 100) {
    setPagination({ pageSize, currentPage: 1 });
  }

  useEffect(() => {
    async function fetchMaxCreatedate() {
      try {
        const res = await fetch(maxCreatedateEndpoint);
        const data = (await res.json()) as { maxCreatedate?: string | null };

        if (res.ok && data.maxCreatedate) {
          setMaxCreatedate(data.maxCreatedate);
          setFilters((prev) => ({ ...prev, createdate: data.maxCreatedate! }));
        }
      } catch {
        // 获取失败时不设置默认日期，按无日期筛选展示全部数据
      } finally {
        setInitialized(true);
      }
    }

    fetchMaxCreatedate();
  }, [maxCreatedateEndpoint]);

  useEffect(() => {
    if (!initialized) return;

    async function fetchData() {
      setLoading(true);
      setErrorMessage(null);

      try {
        const queryString = buildDimensionQueryString(pagination, sort, filters);
        const res = await fetch(`${apiEndpoint}?${queryString}`);
        const data = (await res.json()) as DimensionApiResponse;

        if (!res.ok) {
          throw new Error((data as { error?: string }).error || "请求失败");
        }

        setRows(data.rows ?? []);
        setTotal(data.total ?? 0);
      } catch (error) {
        setErrorMessage(
          error instanceof Error
            ? error.message
            : "读取 Supabase 数据失败，请检查环境变量和表权限。"
        );
      } finally {
        setLoading(false);
      }
    }

    fetchData();
  }, [initialized, apiEndpoint, pagination, sort, filters]);

  return (
    <div className="min-h-screen px-4 py-6 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-7xl">
        <div className="mb-6">
          <h1 className="text-2xl font-bold text-gray-900">{title}</h1>
          <p className="mt-1 text-sm text-gray-600">数据来源：{sourceLabel}</p>
        </div>

        <DimensionFilters
          filters={filters}
          onChange={handleFiltersChange}
          defaultCreatedate={maxCreatedate ?? ""}
        />

        {loading ? (
          <div className="rounded-lg border border-gray-200 bg-white p-8 text-center text-gray-500">
            加载中…
          </div>
        ) : errorMessage ? (
          <div className="rounded-lg border border-red-200 bg-red-50 p-4 text-red-700">
            {errorMessage}
          </div>
        ) : (
          <>
            <DimensionTable
              rows={rows}
              sort={sort}
              onSortChange={handleSortChange}
            />
            <DimensionPagination
              currentPage={pagination.currentPage}
              pageSize={pagination.pageSize}
              total={total}
              onPageChange={handlePageChange}
              onPageSizeChange={handlePageSizeChange}
            />
          </>
        )}
      </div>
    </div>
  );
}
