import { NextResponse } from "next/server";
import { getGoodDimensionMaxCreatedate } from "@/lib/supabase";

/** 将该 API 路由标记为边缘运行时，以便部署到 Cloudflare Pages 等边缘平台 */
export const runtime = "edge";

/**
 * 返回 kl8_good_dimension_daily 的最新开奖日期，
 * 供好维度推荐页面设置默认日期筛选。
 */
export async function GET() {
  try {
    const maxCreatedate = await getGoodDimensionMaxCreatedate();
    return NextResponse.json({ maxCreatedate });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Unknown server error";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
