import { promises as fs } from 'fs'
import path from 'path'
import { unstable_cache } from 'next/cache'

export interface USMarketItem {
  key: string
  name: string
  nameEn: string
  symbol: string
  unit: string
  category: 'us' | 'vix' | 'fx' | 'rate'
  value: number
  previous: number | null
  change: number | null
  changePct: number | null
  changeUnit?: 'bp'
  period?: string
}

export interface USMarketSnapshotData {
  meta: {
    source: string
    updatedAt: string
  }
  items: USMarketItem[]
}

// 服务端读取 public/data/us-market-snapshot.json（由 fetch-us-market-snapshot.py 生成）。
export const getUSMarketSnapshot = unstable_cache(
  async (): Promise<USMarketSnapshotData | null> => {
    try {
      const filePath = path.join(process.cwd(), 'public', 'data', 'us-market-snapshot.json')
      const raw = await fs.readFile(filePath, 'utf-8')
      return JSON.parse(raw) as USMarketSnapshotData
    } catch {
      return null
    }
  },
  ['us-market-snapshot'],
  { revalidate: 3600 }
)
