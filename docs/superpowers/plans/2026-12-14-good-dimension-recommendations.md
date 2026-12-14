# 好维度推荐独立页面 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 新增一个与维度单号推荐同构的好维度推荐页面，默认按推荐号倒序，并在 AI 问答下显示导航入口。

**Architecture:** 直接查询 `kl8_good_dimension_daily`，用 `tuijian_num IS NOT NULL` 识别推荐行，Supabase 在数据库端完成筛选、排序、总数和分页。前端提取原单号推荐页为共享组件，原页面与新页面只保留各自标题、接口和默认排序配置。

**Tech Stack:** Next.js 15.5.2、React 19、TypeScript、Supabase PostgREST、Edge Runtime、Node.js 内置 test runner。

**Spec:** `docs/superpowers/specs/2026-12-14-good-dimension-recommendations-design.md`

## Global Constraints

- 所有新 API 路由必须 `export const runtime = "edge"`。
- 不修改业务表，不写任何现有 `kl8_*` 数据，不新增视图。
- 每行表示一次推荐，只取 `tuijian_num IS NOT NULL`。
- 新页面默认 `tuijian_num DESC`，同号时 `dimension ASC`；原页面仍默认 `dimension ASC`。
- 不自行启动 dev server，不自动 commit/push。
- 使用 `C:\Program Files\nodejs\npm.cmd` 执行 lint/build；保留 `experimental.cpus: 1`。

## Review Focus

- 未推荐行混入列表：Task 1 主查询和最大日期查询都必须过滤 `tuijian_num IS NOT NULL`。
- 推荐号相同导致分页顺序不稳定：Task 1 在非维度排序时增加 `dimension ASC` 次级排序。
- 默认方向被旧默认覆盖：Task 1 测试推荐号倒序，Task 3 显式传入新默认排序并保留原页面默认值。
- 无效 URL 参数或超范围页码：Task 2 复用 `parseDimensionQueryParams`，Task 1 测试 0-based 闭区间分页。
- 日快照清理或真实数据权限造成空数据：Task 4 用真实 Supabase 数据验证非空推荐行、日期和排序。

---

### Task 1: 单表服务端查询

**Files:**
- Create: `lib/good-dimension-query.ts`
- Modify: `lib/supabase.ts`
- Test: `tests/good-dimension-query.test.mjs`

**Interfaces:**
- Produces: `GOOD_DIMENSION_DEFAULT_SORT: SortState = { key: "tuijian_num", direction: "desc" }`。
- Produces: `applyGoodDimensionQuery<T extends GoodDimensionQuery>(query: T, params: DimensionQueryParams): T`。
- Produces: `getGoodDimensionRecommendations(params: DimensionQueryParams): Promise<{ rows: Kl8GoodDimensionRecommendation[]; total: number }>`。
- Produces: `getGoodDimensionMaxCreatedate(): Promise<string | null>`。
- Produces: `Kl8GoodDimensionRecommendation = Kl8DimensionStep & { source_issue: number | null }`。

- [ ] **Step 1: 写失败的查询契约测试**

用 `node:test`、`node:assert/strict` 和记录调用的 fake query 验证：
1. 默认推荐号倒序、25 条/页时先过滤 `not("tuijian_num", "is", null)`，再调用 `order("tuijian_num", { ascending: false })`、`order("dimension", { ascending: true })`、`range(0, 24)`。
2. 第 3 页、50 条/页、维度降序时调用 `range(100, 149)`，不重复添加维度次级排序。
3. 维度模糊搜索、日期次日边界、最大步长/当前距离/推荐号的单值及区间筛选映射到正确方法。
4. `GOOD_DIMENSION_DEFAULT_SORT` 深等于 `{ key: "tuijian_num", direction: "desc" }`。

- [ ] **Step 2: 运行测试并确认失败**

Run: `node --experimental-strip-types --test tests/good-dimension-query.test.mjs`
Expected: FAIL，原因是 `lib/good-dimension-query.ts` 尚不存在。

- [ ] **Step 3: 实现查询辅助模块**

只使用类型导入。先应用推荐号非空过滤，再复用 `DimensionQueryParams` 的数字和日期语义，最后按指定字段排序并分页。主排序不是 `dimension` 时追加 `dimension ASC`。

- [ ] **Step 4: 运行测试并确认通过**

Run: `node --experimental-strip-types --test tests/good-dimension-query.test.mjs`
Expected: 4 个测试全部 PASS。

- [ ] **Step 5: 添加 Supabase 查询函数**

`getGoodDimensionRecommendations` 从 `kl8_good_dimension_daily` 选择全部列和精确总数，交给辅助函数；`getGoodDimensionMaxCreatedate` 同样过滤推荐号非空，按 `createdate DESC` 取一行并截取日期。

- [ ] **Step 6: 回归检查**

Run: `node --experimental-strip-types --test tests/good-dimension-query.test.mjs`
Run: `& "C:\Program Files\nodejs\npm.cmd" exec tsc -- --noEmit`
Expected: 全部 PASS。

### Task 2: Edge API 路由

**Files:**
- Create: `app/api/good-dimensions/route.ts`
- Create: `app/api/good-dimensions/max-createdate/route.ts`

**Interfaces:**
- Produces: `GET /api/good-dimensions` → `{ rows, total, page, pageSize }`。
- Produces: `GET /api/good-dimensions/max-createdate` → `{ maxCreatedate }`。

- [ ] **Step 1: 实现两个路由**

复用原路由的解析、响应和错误结构，分别调用 Task 1 两个查询函数；两个文件都声明 Edge Runtime。

- [ ] **Step 2: 验证**

Run: `node --experimental-strip-types --test tests/good-dimension-query.test.mjs`
Run: `& "C:\Program Files\nodejs\npm.cmd" exec tsc -- --noEmit`
Expected: 全部 PASS。

### Task 3: 共享页面、独立页面与导航

**Files:**
- Create: `components/DimensionExplorer.tsx`
- Modify: `app/kl8/dimensions/page.tsx`
- Create: `app/kl8/good-dimensions/page.tsx`
- Modify: `lib/navigation.ts`

**Interfaces:**
- Produces: `DimensionExplorer(props: { title: string; sourceLabel: string; apiEndpoint: string; maxCreatedateEndpoint: string; defaultSort?: SortState })`。

- [ ] **Step 1: 提取共享页面并保留原行为**

将原页面初始化、请求、筛选、排序和分页逻辑移入共享组件。`defaultSort` 缺省为 `DEFAULT_SORT`，依赖数组完整包含 `initialized`。原页面只传原标题、表名和原 API 地址，不传默认排序。

- [ ] **Step 2: 添加好维度页面与导航**

新页面标题为“快乐8 好维度推荐”，来源为 `kl8_good_dimension_daily`，显式传 `GOOD_DIMENSION_DEFAULT_SORT`。导航在 AI 问答后添加 `{ label: "好维度推荐", href: "/kl8/good-dimensions" }`。

- [ ] **Step 3: 验证**

Run: `node --experimental-strip-types --test tests/good-dimension-query.test.mjs`
Run: `& "C:\Program Files\nodejs\npm.cmd" run lint`
Expected: 测试 PASS；lint 无错误，且不再出现原 `initialized` hook 警告。

### Task 4: 文档与整体验证

**Files:**
- Modify: `README.md`
- Modify: `CLAUDE.md`

- [ ] **Step 1: 补充页面说明**

记录新页面、单表数据口径、推荐号非空过滤和默认倒序，不添加任何 SQL 部署步骤。

- [ ] **Step 2: 运行完整自动验证**

Run: `node --experimental-strip-types --test tests/good-dimension-query.test.mjs`
Run: `& "C:\Program Files\nodejs\npm.cmd" exec tsc -- --noEmit`
Run: `& "C:\Program Files\nodejs\npm.cmd" run lint`
Run: `& "C:\Program Files\nodejs\npm.cmd" run build`
Expected: 全部 PASS，构建列出 `/kl8/good-dimensions` 与两个新 API。

- [ ] **Step 3: 真实数据验证**

直接查询 Supabase：最近推荐日期存在；返回行 `tuijian_num` 全部非空；默认第一页按推荐号倒序且同号按维度升序；总数与推荐行数一致。若线上表结构发生变化，明确报告，不声称验证通过。

- [ ] **Step 4: 报告工作区状态**

Run: `git status --short`
Expected: 只报告本功能变更；不提交、不推送，不覆盖主工作区已有改动。
