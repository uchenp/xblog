#!/usr/bin/env python3
"""
拉取 FRED 官方美国国债收益率数据（DGS2 / DGS10），按月度均值聚合，
计算 10Y-2Y 利差（bp），生成 public/data/treasury-yields.json。

数据源：https://fred.stlouisfed.org/series/DGS2 与 DGS10（美国财政部，FRED 托管）
用法：
    python scripts/fetch-treasury-yields.py                # 最近 10 年
    python scripts/fetch-treasury-yields.py --years 5      # 最近 5 年
"""

import argparse
import csv
import io
import json
import os
import subprocess
import sys
import urllib.request
from collections import defaultdict
from datetime import date

FRED_CSV = "https://fred.stlouisfed.org/graph/fredgraph.csv?id=DGS2,DGS10"


def fetch_csv() -> str:
    """优先用 urllib，失败则回退到 curl（某些网络环境 urllib 会被 FRED 断开）。"""
    req = urllib.request.Request(
        FRED_CSV,
        headers={"User-Agent": "Mozilla/5.0 (compatible; xblog-treasury/1.0)"},
    )
    try:
        with urllib.request.urlopen(req, timeout=30) as resp:
            return resp.read().decode("utf-8-sig")
    except Exception as e:
        print(f"urllib 拉取失败({e})，回退到 curl…", file=sys.stderr)
        out = subprocess.run(
            ["curl", "-s", "-L", "--max-time", "60", "-A",
             "Mozilla/5.0 (compatible; xblog-treasury/1.0)", FRED_CSV],
            capture_output=True,
        )
        if out.returncode != 0 or not out.stdout:
            raise RuntimeError(f"curl 拉取也失败: {out.stderr.decode(errors='ignore')[:200]}")
        return out.stdout.decode("utf-8-sig")


def num(value: str):
    value = (value or "").strip()
    if not value or value in (".", "NA", "null"):
        return None
    try:
        return float(value)
    except ValueError:
        return None


def build(years: int) -> dict:
    raw = fetch_csv()
    reader = csv.DictReader(io.StringIO(raw))

    # 逐日读取，记录日期与两个收益率（跳过任一缺失的日子）
    daily = []
    for row in reader:
        d = row.get("observation_date", "").strip()
        y2, y10 = num(row.get("DGS2")), num(row.get("DGS10"))
        if not d or y2 is None or y10 is None:
            continue
        try:
            day = date.fromisoformat(d)
        except ValueError:
            continue
        daily.append((day, y2, y10))

    if not daily:
        raise RuntimeError("FRED 返回的数据中没有有效收益率记录")

    latest = daily[-1][0]
    # 起点：最新日期往前推 N 年（按月份对齐到月初）
    start_year, start_month = latest.year - years, latest.month
    cutoff = date(start_year, start_month, 1)

    # 按 (年, 月) 分组求月度均值
    buckets = defaultdict(lambda: {"y2": [], "y10": []})
    for day, y2, y10 in daily:
        if day < cutoff:
            continue
        buckets[(day.year, day.month)]["y2"].append(y2)
        buckets[(day.year, day.month)]["y10"].append(y10)

    series = []
    for (year, month) in sorted(buckets):
        vals = buckets[(year, month)]
        y2 = round(sum(vals["y2"]) / len(vals["y2"]), 2)
        y10 = round(sum(vals["y10"]) / len(vals["y10"]), 2)
        spread = round((y10 - y2) * 100)  # bp
        series.append(
            {
                "month": f"{year:04d}-{month:02d}",
                "y2": y2,
                "y10": y10,
                "spread": spread,
                # 分段字段：正/负利差各占一条线，便于紫/红分色绘制
                "spreadPos": spread if spread >= 0 else None,
                "spreadNeg": spread if spread < 0 else None,
            }
        )

    return {
        "meta": {
            "source": "FRED · DGS2 / DGS10（美国财政部）",
            "sourceUrl": "https://fred.stlouisfed.org/series/DGS10",
            "csvUrl": FRED_CSV,
            "updatedAt": latest.isoformat(),
            "years": years,
            "count": len(series),
            "unitYield": "%",
            "unitSpread": "bp",
        },
        "series": series,
    }


def main() -> int:
    parser = argparse.ArgumentParser(description="生成美债 2Y/10Y 收益率与利差数据")
    parser.add_argument("--years", type=int, default=10, help="回溯年数（默认 10）")
    parser.add_argument(
        "--output",
        default=os.path.join("public", "data", "treasury-yields.json"),
        help="输出路径",
    )
    args = parser.parse_args()

    data = build(args.years)
    out = os.path.abspath(args.output)
    os.makedirs(os.path.dirname(out), exist_ok=True)
    with open(out, "w", encoding="utf-8") as f:
        json.dump(data, f, ensure_ascii=False, indent=2)
        f.write("\n")

    s = data["series"]
    print(f"已写入: {out}")
    print(f"月份数: {len(s)}  区间: {s[0]['month']} ~ {s[-1]['month']}")
    last = s[-1]
    print(
        f"最新({last['month']}): 2Y={last['y2']}%  10Y={last['y10']}%  "
        f"利差={last['spread']}bp"
    )
    return 0


if __name__ == "__main__":
    sys.exit(main())
