"""使用真实 Supabase 数据验证好维度推荐页的默认查询口径。"""
import json
import pathlib
import urllib.parse
import urllib.request

env = {}
for line in pathlib.Path(".env.local").read_text(encoding="utf-8").splitlines():
    if "=" in line and not line.lstrip().startswith("#"):
        key, value = line.split("=", 1)
        env[key] = value

base = env.get("SUPABASE_URL") or env["NEXT_PUBLIC_SUPABASE_URL"]
key = (
    env.get("SUPABASE_PUBLISHABLE_KEY")
    or env.get("SUPABASE_ANON_KEY")
    or env["NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY"]
)


def get(params):
    request = urllib.request.Request(
        f"{base}/rest/v1/kl8_good_dimension_daily?{urllib.parse.urlencode(params)}",
        headers={
            "apikey": key,
            "Authorization": f"Bearer {key}",
            "Prefer": "count=exact",
        },
    )
    with urllib.request.urlopen(request, timeout=60) as response:
        return dict(response.headers), json.load(response)


_, max_rows = get(
    {
        "select": "createdate",
        "order": "createdate.desc",
        "limit": "1",
    }
)
assert max_rows, "没有日快照数据"
latest = max_rows[0]["createdate"]

headers, rows = get(
    {
        "select": "dimension,createdate,weidu_num,tuijian_num,source_issue",
        "createdate": f"eq.{latest}",
        "order": "tuijian_num.desc.nullslast,dimension.asc,createdate.desc",
        "limit": "25",
        "offset": "0",
    }
)
assert rows, "最新日期没有数据"
keys = [(-(row["tuijian_num"] if row["tuijian_num"] is not None else -1), row["dimension"]) for row in rows]
assert keys == sorted(keys), "默认排序不符合推荐号倒序、同号维度升序"
content_range = next(
    (value for key, value in headers.items() if key.lower() == "content-range"),
    "",
)
print("最近推荐日期:", latest)
print("第一页条数:", len(rows), "Content-Range:", content_range)
print("推荐号范围:", rows[-1]["tuijian_num"], "→", rows[0]["tuijian_num"])
print("排序与非空校验: PASS")
