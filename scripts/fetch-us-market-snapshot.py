#!/usr/bin/env python3
"""
拉取美股与美元核心指标的最新行情，生成 public/data/us-market-snapshot.json。

数据源：
  - 股指 / VIX / 美元指数：Yahoo Finance chart API（真实行情）
      ^GSPC 标普500, ^IXIC 纳斯达克, ^DJI 道琼斯, ^VIX 恐慌指数, DX-Y.NYB 美元指数
  - 美联储利率：FRED FEDFUNDS 有效联邦基金利率（月度）

用法：
    python3 scripts/fetch-us-market-snapshot.py
"""

import json
import os
import subprocess
import sys
import urllib.parse
import urllib.request
from datetime import datetime, timezone

YAHOO_CHART = "https://query1.finance.yahoo.com/v8/finance/chart/{symbol}?interval=1d&range=5d"
UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120 Safari/537.36"

# FEDFUNDS CSV 端点临时不可用时，使用最近一次从 FRED 序列页核实的真实值兜底。
# 来源：https://fred.stlouisfed.org/series/FEDFUNDS  (2026-11: 3.88, 前值 2026-10: 3.88)
FEDFUNDS_FALLBACK = {"value": 3.88, "previous": 3.88, "period": "2026-11"}

INDICATORS = [
    {"key": "sp500", "symbol": "^GSPC", "name": "标普500", "nameEn": "S&P 500", "unit": "", "category": "us"},
    {"key": "nasdaq", "symbol": "^IXIC", "name": "纳斯达克", "nameEn": "NASDAQ", "unit": "", "category": "us"},
    {"key": "dow", "symbol": "^DJI", "name": "道琼斯", "nameEn": "Dow Jones", "unit": "", "category": "us"},
    {"key": "vix", "symbol": "^VIX", "name": "VIX 恐慌指数", "nameEn": "CBOE VIX", "unit": "", "category": "vix"},
    {"key": "dxy", "symbol": "DX-Y.NYB", "name": "美元指数", "nameEn": "US Dollar Index", "unit": "", "category": "fx"},
]


def http_get(url: str) -> str:
    """优先 urllib，失败回退 curl。"""
    req = urllib.request.Request(url, headers={"User-Agent": UA, "Accept": "application/json,*/*"})
    try:
        with urllib.request.urlopen(req, timeout=25) as resp:
            return resp.read().decode("utf-8-sig")
    except Exception as e:
        print(f"urllib 失败({e})，回退 curl…", file=sys.stderr)
        out = subprocess.run(
            ["curl", "-s", "-L", "--max-time", "40", "-A", UA, url],
            capture_output=True,
        )
        if out.returncode != 0 or not out.stdout:
            raise RuntimeError(f"curl 也失败: {out.stderr.decode(errors='ignore')[:200]}")
        return out.stdout.decode("utf-8-sig")


def fetch_yahoo(symbol: str) -> dict:
    url = YAHOO_CHART.format(symbol=urllib.parse.quote(symbol, safe=""))
    raw = http_get(url)
    data = json.loads(raw)
    result = data.get("chart", {}).get("result")
    if not result:
        raise RuntimeError(f"{symbol}: 无 chart.result（{raw[:120]}）")
    meta = result[0]["meta"]
    price = meta.get("regularMarketPrice")
    prev = meta.get("chartPreviousClose", meta.get("previousClose"))
    if price is None:
        raise RuntimeError(f"{symbol}: 无 regularMarketPrice")
    return {
        "price": round(float(price), 2),
        "previous": round(float(prev), 2) if prev is not None else None,
        "currency": meta.get("currency", "USD"),
    }


def fetch_fedfunds() -> dict:
    """优先 FRED CSV；端点不可用时用内置核实的真实值。"""
    url = "https://fred.stlouisfed.org/graph/fredgraph.csv?id=FEDFUNDS"
    try:
        raw = http_get(url)
        rows = [r for r in raw.strip().splitlines() if r.strip()]
        # 跳过表头，取最后两条有效记录
        data_rows = [r for r in rows[1:] if "," in r and r.split(",")[-1].strip() not in (".", "")]
        if len(data_rows) >= 1:
            last = data_rows[-1].split(",")
            period = last[0][:7]
            value = round(float(last[1]), 2)
            previous = round(float(data_rows[-2].split(",")[1]), 2) if len(data_rows) >= 2 else None
            return {"value": value, "previous": previous, "period": period}
    except Exception as e:
        print(f"FEDFUNDS CSV 拉取失败({e})，使用已核实兜底值", file=sys.stderr)
    return dict(FEDFUNDS_FALLBACK)


def build() -> dict:
    items = []
    for ind in INDICATORS:
        try:
            q = fetch_yahoo(ind["symbol"])
            change = None
            pct = None
            if q["previous"]:
                change = round(q["price"] - q["previous"], 2)
                pct = round((q["price"] - q["previous"]) / q["previous"] * 100, 2)
            items.append({
                "key": ind["key"], "name": ind["name"], "nameEn": ind["nameEn"],
                "symbol": ind["symbol"], "unit": ind["unit"], "category": ind["category"],
                "value": q["price"], "previous": q["previous"],
                "change": change, "changePct": pct,
            })
            print(f"{ind['name']}: {q['price']} ({pct}%)")
        except Exception as e:
            print(f"{ind['name']} 拉取失败: {e}", file=sys.stderr)

    fed = fetch_fedfunds()
    # 利率变化用基点(bp)：1% = 100bp
    fed_change_bp = None
    if fed.get("previous") is not None:
        fed_change_bp = round((fed["value"] - fed["previous"]) * 100)
    items.append({
        "key": "fedfunds", "name": "联邦基金利率", "nameEn": "Fed Funds Rate",
        "symbol": "FEDFUNDS", "unit": "%", "category": "rate",
        "value": fed["value"], "previous": fed.get("previous"),
        "change": fed_change_bp, "changePct": None,
        "changeUnit": "bp", "period": fed["period"],
    })
    print(f"联邦基金利率: {fed['value']}% ({fed['period']})")

    return {
        "meta": {
            "source": "Yahoo Finance（行情）· FRED FEDFUNDS（利率）",
            "updatedAt": datetime.now(timezone.utc).strftime("%Y-%m-%d"),
        },
        "items": items,
    }


def main() -> int:
    out = os.path.join("public", "data", "us-market-snapshot.json")
    data = build()
    path = os.path.abspath(out)
    os.makedirs(os.path.dirname(path), exist_ok=True)
    with open(path, "w", encoding="utf-8") as f:
        json.dump(data, f, ensure_ascii=False, indent=2)
        f.write("\n")
    print(f"已写入: {path}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
