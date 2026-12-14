import { NextRequest, NextResponse } from "next/server";
import { getGoodDimensionRecommendations } from "@/lib/supabase";
import { parseDimensionQueryParams } from "@/lib/table-utils";

/** 将该 API 路由标记为边缘运行时，以便部署到 Cloudflare Pages 等边缘平台 */
export const runtime = "edge";

/**
 * 返回 kl8_good_dimension_daily 中经过筛选、排序、分页的全部维度记录。
 * 默认由客户端指定推荐号倒序。
 */
export async function GET(request: NextRequest) {
  try {
    const { pagination, sort, filters } = parseDimensionQueryParams(
      request.nextUrl.searchParams
    );

    const { rows, total } = await getGoodDimensionRecommendations({
      page: pagination.currentPage,
      pageSize: pagination.pageSize,
      sortField: sort.key,
      sortDirection: sort.direction,
      filters,
    });

    return NextResponse.json({
      rows,
      total,
      page: pagination.currentPage,
      pageSize: pagination.pageSize,
    });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Unknown server error";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
