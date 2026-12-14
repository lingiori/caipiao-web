# 好维度推荐独立页面设计

日期：2026-12-14

## 目标

在快乐8导航的“AI 问答”下新增“好维度推荐”入口。页面复用“维度单号推荐”的九列表格、筛选、排序和分页体验，默认按推荐号倒序展示最近推荐日期的数据，并允许按日期查看仍保留日快照的历史推荐。

## 数据口径（最终方案）

直接查询 `public.kl8_good_dimension_daily`，不新增视图或关联查询：

- 只取 `tuijian_num IS NOT NULL` 的行，每行表示当天的一次推荐，不混入未推荐维度。
- `tuijian_num` 是推荐号；`source_issue` 是推荐来源期号，保留在返回类型中供后续使用，本期表格仍维持原九列。
- 其余展示列 `dimension`、`weidu_num`、`max_step`、`min_step`、`avg_step`、`current_distance`、`createdate`、`last_updated` 都来自同一行。
- 默认 `tuijian_num DESC`，同号码时用 `dimension ASC` 作为次级排序；非日期主排序时再追加 `createdate DESC`，使跨日期分页也具有稳定的全序。
- 最大日期查询同样只统计有推荐号的行；日明细受后端保留期限制，因此不承诺展示已清理日期的历史快照。

## 方案比较

1. **直接查询日表（已选）**：现有表已经包含 `tuijian_num` 和 `source_issue`，所有页面字段都在一行内。Supabase 查询构造器可以直接完成非空筛选、其他条件、排序、总数和分页，无需新增数据库对象。
2. 只读视图关联推荐表：在新增列之前有意义，现在属于不必要的数据库对象，因此放弃。
3. API 双表查询后内存合并：增加请求与合并复杂度，且不利于数据库端分页，因此不采用。

## 实现

- 在 `lib/supabase.ts` 新增好维度推荐查询及最大推荐日期查询，复用现有 `FilterState`、`SortState`、`PaginationState` 和 URL 参数契约。
- 新增 Edge API：`/api/good-dimensions`、`/api/good-dimensions/max-createdate`。
- 将原单号推荐页的数据加载与展示提取为共享组件；原页面使用维度升序，新页面使用推荐号倒序。两个页面复用现有筛选、表格和分页组件。
- 新增 `/kl8/good-dimensions` 页面，并在 `lib/navigation.ts` 的“AI 问答”后添加“好维度推荐”。

## 边界与验证

- 不修改推荐算法、不写任何 `kl8_*` 业务表、不改变原页面默认排序与筛选行为。
- 不自行启动 dev server，不自动 commit/push。
- 使用 Node 内置测试验证查询条件、倒序和分页，使用 TypeScript、ESLint、生产构建验证应用，并用真实 Supabase 数据检查推荐非空筛选和默认排序。
