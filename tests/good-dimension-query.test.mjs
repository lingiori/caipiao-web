import test from "node:test";
import assert from "node:assert/strict";

import {
  GOOD_DIMENSION_DEFAULT_SORT,
  applyGoodDimensionQuery,
} from "../lib/good-dimension-query.ts";

class FakeQuery {
  calls = [];

  not(...args) { this.calls.push(["not", ...args]); return this; }
  ilike(...args) { this.calls.push(["ilike", ...args]); return this; }
  gte(...args) { this.calls.push(["gte", ...args]); return this; }
  lt(...args) { this.calls.push(["lt", ...args]); return this; }
  gt(...args) { this.calls.push(["gt", ...args]); return this; }
  lte(...args) { this.calls.push(["lte", ...args]); return this; }
  eq(...args) { this.calls.push(["eq", ...args]); return this; }
  order(...args) { this.calls.push(["order", ...args]); return this; }
  range(...args) { this.calls.push(["range", ...args]); return this; }
}

function numberFilter(operator = ">", value = null, min = null, max = null) {
  return { operator, value, min, max };
}

function params(overrides = {}) {
  return {
    page: 1,
    pageSize: 25,
    sortField: GOOD_DIMENSION_DEFAULT_SORT.key,
    sortDirection: GOOD_DIMENSION_DEFAULT_SORT.direction,
    filters: {
      dimension: "",
      createdate: "",
      max_step: numberFilter(),
      current_distance: numberFilter(),
      tuijian_num: numberFilter(),
    },
    ...overrides,
  };
}

test("默认展示全部维度，按推荐号倒序、维度升序稳定分页", () => {
  const query = new FakeQuery();
  const result = applyGoodDimensionQuery(query, params());

  assert.equal(result, query);
  assert.deepEqual(GOOD_DIMENSION_DEFAULT_SORT, { key: "tuijian_num", direction: "desc" });
  assert.deepEqual(query.calls, [
    ["order", "tuijian_num", { ascending: false, nullsFirst: false }],
    ["order", "dimension", { ascending: true }],
    ["order", "createdate", { ascending: false }],
    ["range", 0, 24],
  ]);
});

test("维度主排序不重复添加次级排序，第三页使用正确闭区间", () => {
  const query = new FakeQuery();
  applyGoodDimensionQuery(query, params({
    page: 3,
    pageSize: 50,
    sortField: "dimension",
    sortDirection: "desc",
  }));

  assert.deepEqual(query.calls, [
    ["order", "dimension", { ascending: false }],
    ["order", "createdate", { ascending: false }],
    ["range", 100, 149],
  ]);
});

test("所有筛选字段映射到正确的 Supabase 条件", () => {
  const query = new FakeQuery();
  applyGoodDimensionQuery(query, params({
    pageSize: 10,
    sortField: "createdate",
    sortDirection: "asc",
    filters: {
      dimension: "严格3μ",
      createdate: "2026-12-13",
      max_step: numberFilter(">=", 8),
      current_distance: numberFilter("range", null, 2, 9),
      tuijian_num: numberFilter("<=", 70),
    },
  }));

  assert.deepEqual(query.calls, [
    ["ilike", "dimension", "%严格3μ%"],
    ["gte", "createdate", "2026-12-13"],
    ["lt", "createdate", "2026-12-14"],
    ["gte", "max_step", 8],
    ["gte", "current_distance", 2],
    ["lte", "current_distance", 9],
    ["lte", "tuijian_num", 70],
    ["order", "createdate", { ascending: true }],
    ["order", "dimension", { ascending: true }],
    ["range", 0, 9],
  ]);
});

test("空筛选值不会生成数字比较条件", () => {
  const query = new FakeQuery();
  applyGoodDimensionQuery(query, params({
    filters: {
      dimension: "   ",
      createdate: "",
      max_step: numberFilter("range"),
      current_distance: numberFilter(">"),
      tuijian_num: numberFilter("range"),
    },
  }));

  assert.deepEqual(query.calls, [
    ["order", "tuijian_num", { ascending: false, nullsFirst: false }],
    ["order", "dimension", { ascending: true }],
    ["order", "createdate", { ascending: false }],
    ["range", 0, 24],
  ]);
});
