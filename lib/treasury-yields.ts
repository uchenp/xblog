import { promises as fs } from 'fs'
import path from 'path'
import { unstable_cache } from 'next/cache'

// 美债 2Y/10Y 收益率与利差（月度均值）。数据由 scripts/fetch-treasury-yields.py
// 从 FRED 官方 DGS2/DGS10 生成，输出至 public/data/treasury-yields.json。

export interface TreasuryPoint {
  /** 月份 YYYY-MM */
  month: string
  /** 2 年期收益率，单位 % */
  y2: number
  /** 10 年期收益率，单位 % */
  y10: number
  /** 10Y - 2Y 利差，单位 bp */
  spread: number
  /** 利差 >= 0 时的值，否则 null（用于紫/红分色绘制） */
  spreadPos: number | null
  /** 利差 < 0 时的值，否则 null */
  spreadNeg: number | null
}

export interface TreasuryYieldsData {
  meta: {
    source: string
    sourceUrl: string
    csvUrl: string
    /** 原始数据最新日期 YYYY-MM-DD */
    updatedAt: string
    years: number
    count: number
    unitYield: string
    unitSpread: string
  }
  series: TreasuryPoint[]
}

// 服务端读取一次，避免客户端重复请求；数据每日更新一次即可。
export const getTreasuryYields = unstable_cache(
  async (): Promise<TreasuryYieldsData | null> => {
    try {
      const filePath = path.join(process.cwd(), 'public', 'data', 'treasury-yields.json')
      const raw = await fs.readFile(filePath, 'utf-8')
      return JSON.parse(raw) as TreasuryYieldsData
    } catch {
      return null
    }
  },
  ['treasury-yields'],
  { revalidate: 86400 }
)
