'use client'

import { useState, useCallback, useEffect, useRef } from 'react'
import { TrendingUp, TrendingDown, Minus, ChevronLeft, ChevronRight } from 'lucide-react'
import { macroIndicators, getCategoryColor, type MacroJsonData } from '@/lib/macro-data'
import type { USMarketItem, USMarketSnapshotData } from '@/lib/us-market-snapshot'

type ApiResponse = MacroJsonData

const AUTO_PLAY_INTERVAL = 5000

interface SnapshotPage {
  kind: 'cn' | 'us'
  label: string
  items: any[]
}

interface MacroSnapshotProps {
  cnData?: MacroJsonData | null
  usData?: USMarketSnapshotData | null
}

export function MacroSnapshot({ cnData = null, usData = null }: MacroSnapshotProps) {
  const [currentPage, setCurrentPage] = useState(0)
  const [isTransitioning, setIsTransitioning] = useState(false)
  const [exitDir, setExitDir] = useState<'left' | 'right' | null>(null)
  const [isPaused, setIsPaused] = useState(false)
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null)

  const buildPages = useCallback((): SnapshotPage[] => {
    // 第 1 页：中国宏观核心指标
    const cnKeys: Array<{ key: keyof ApiResponse; id: string; name: string; unit: string; category: string }> = [
      { key: 'gdp', id: 'gdp', name: 'GDP 增速', unit: '%', category: 'growth' },
      { key: 'cpi', id: 'cpi', name: 'CPI', unit: '%', category: 'inflation' },
      { key: 'pmi', id: 'pmi', name: '制造业 PMI', unit: '', category: 'growth' },
      { key: 'm2', id: 'm2', name: 'M2 增速', unit: '%', category: 'finance' },
    ]

    const cnItems: any[] = []
    for (const item of cnKeys) {
      if (cnData?.[item.key]) {
        const d = cnData[item.key]!
        cnItems.push({
          id: item.id,
          name: item.name,
          latestValue: d.latestValue,
          previousValue: d.previousValue,
          unit: item.unit,
          period: d.period,
          yoy: d.yoy,
          trend: d.trend,
          category: item.category,
        })
      } else {
        const staticItem = macroIndicators.find((m) => m.id === item.id)
        if (staticItem) cnItems.push(staticItem)
      }
    }

    // 第 2 页：美国市场指标
    const usItems: USMarketItem[] = usData?.items ?? []

    return [
      { kind: 'cn' as const, label: '中国宏观', items: cnItems },
      { kind: 'us' as const, label: '美国市场', items: usItems },
    ]
  }, [cnData, usData])

  const pages = buildPages()

  const resetAutoPlay = useCallback(() => {
    if (timerRef.current) clearInterval(timerRef.current)
    if (!isPaused) {
      timerRef.current = setInterval(() => {
        handleNext()
      }, AUTO_PLAY_INTERVAL)
    }
  }, [isPaused])

  const handleNext = useCallback(() => {
    if (isTransitioning) return
    setIsTransitioning(true)
    setExitDir('left')
    setTimeout(() => {
      setCurrentPage((prev) => (prev + 1) % pages.length)
      setExitDir(null)
      setIsTransitioning(false)
    }, 350)
  }, [isTransitioning, pages.length])

  const handlePrev = useCallback(() => {
    if (isTransitioning) return
    setIsTransitioning(true)
    setExitDir('right')
    setTimeout(() => {
      setCurrentPage((prev) => (prev - 1 + pages.length) % pages.length)
      setExitDir(null)
      setIsTransitioning(false)
    }, 350)
  }, [isTransitioning, pages.length])

  const handleGoTo = useCallback((page: number) => {
    if (isTransitioning || page === currentPage) return
    setIsTransitioning(true)
    setExitDir(page > currentPage ? 'left' : 'right')
    setTimeout(() => {
      setCurrentPage(page)
      setExitDir(null)
      setIsTransitioning(false)
    }, 350)
    resetAutoPlay()
  }, [isTransitioning, currentPage, pages.length, resetAutoPlay])

  useEffect(() => {
    if (!isPaused) {
      resetAutoPlay()
    }
    return () => {
      if (timerRef.current) clearInterval(timerRef.current)
    }
  }, [isPaused, resetAutoPlay])

  const current = pages[currentPage] ?? pages[0]
  const nextIndex = exitDir === 'left'
    ? (currentPage + 1) % pages.length
    : (currentPage - 1 + pages.length) % pages.length

  const getSlideStyle = () => {
    if (!exitDir) return { opacity: 1, transform: 'translateX(0)' }
    if (exitDir === 'left') return { opacity: 0, transform: 'translateX(-20px)' }
    return { opacity: 0, transform: 'translateX(20px)' }
  }

  const getEnterStyle = () => {
    if (!exitDir) return {}
    if (exitDir === 'left') return { opacity: 0, transform: 'translateX(20px)' }
    return { opacity: 0, transform: 'translateX(-20px)' }
  }

  return (
    <div
      className="mt-6"
      onMouseEnter={() => setIsPaused(true)}
      onMouseLeave={() => setIsPaused(false)}
    >
      {/* 两页行数一致（移动端各 2 行 / 桌面各 1 行），切换时 Hero 高度不变 */}
      <div className="relative" style={{ minHeight: '120px' }}>
        {exitDir && (
          <div
            className="absolute inset-0 transition-all duration-350 ease-out"
            style={getEnterStyle()}
          >
            <PageCards page={pages[nextIndex]} />
          </div>
        )}

        <div
          className="transition-all duration-350 ease-out"
          style={getSlideStyle()}
        >
          <PageCards page={current} />
        </div>
      </div>

      {/* 轮播控制 */}
      <div className="flex items-center justify-center gap-3 mt-4">
        <button
          onClick={handlePrev}
          className="p-1 rounded-full hover:bg-background/80 transition-colors text-muted-foreground hover:text-foreground"
          aria-label="上一页"
        >
          <ChevronLeft className="h-4 w-4" />
        </button>

        <div className="flex items-center gap-2">
          <span className="text-[11px] font-medium text-foreground/80 whitespace-nowrap">
            {current?.label}
          </span>
          <div className="flex items-center gap-1.5">
            {pages.map((p, i) => (
              <button
                key={p.kind}
                onClick={() => handleGoTo(i)}
                className={`h-1.5 rounded-full transition-all ${
                  i === currentPage
                    ? 'w-6 bg-primary'
                    : 'w-1.5 bg-muted-foreground/30 hover:bg-muted-foreground/50'
                }`}
                aria-label={`第 ${i + 1} 页：${p.label}`}
              />
            ))}
          </div>
        </div>

        <button
          onClick={handleNext}
          className="p-1 rounded-full hover:bg-background/80 transition-colors text-muted-foreground hover:text-foreground"
          aria-label="下一页"
        >
          <ChevronRight className="h-4 w-4" />
        </button>
      </div>
    </div>
  )
}

function PageCards({ page }: { page: SnapshotPage }) {
  // 两页统一行数：移动端 grid-cols-2/3 均排成 2 行，桌面 sm 断点均排成 1 行，
  // 保证切换页时容器高度不变。
  const gridCls = page.kind === 'us'
    ? 'grid-cols-3 sm:grid-cols-6 gap-2 sm:gap-2.5'
    : 'grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-4'
  return (
    <div className={`grid ${gridCls}`}>
      {page.items.map((item, i) =>
        page.kind === 'us' ? (
          <USCard key={item.key ?? i} item={item} />
        ) : (
          <CnCard key={item.id ?? i} indicator={item} />
        )
      )}
    </div>
  )
}

function CnCard({ indicator }: { indicator: any }) {
  return (
    <div className="rounded-lg border border-border/50 bg-background/60 backdrop-blur-sm p-2 sm:p-2.5">
      <div className="flex items-center justify-between mb-1 gap-1">
        <span className="text-[11px] sm:text-xs text-muted-foreground truncate">{indicator.name}</span>
        {indicator.trend === 'up' ? (
          <TrendingUp className="h-3 w-3 text-emerald-500 shrink-0" />
        ) : indicator.trend === 'down' ? (
          <TrendingDown className="h-3 w-3 text-red-500 shrink-0" />
        ) : (
          <Minus className="h-3 w-3 text-muted-foreground shrink-0" />
        )}
      </div>
      <div className="flex items-baseline gap-0.5">
        <span className="text-sm sm:text-base font-semibold tracking-tight truncate">
          {indicator.latestValue}{indicator.unit}
        </span>
        {indicator.yoy !== null && indicator.yoy !== undefined && (
          <span className={`text-[11px] sm:text-xs font-medium shrink-0 ${indicator.yoy >= 0 ? 'text-emerald-500' : 'text-red-500'}`}>
            {indicator.yoy >= 0 ? '+' : ''}{indicator.yoy}
          </span>
        )}
      </div>
      <div className="mt-1 flex items-center gap-1.5 min-w-0">
        <span className={`inline-flex items-center rounded px-1.5 py-0.5 text-[10px] font-medium shrink-0 ${getCategoryColor(indicator.category)}`}>
          {getCategoryLabel(indicator.category)}
        </span>
        <span className="text-[10px] text-muted-foreground truncate">{indicator.period}</span>
      </div>
    </div>
  )
}

function formatValue(v: number, key?: string): string {
  // 股指数值较大，在窄卡片里用整数显示；其余（VIX/美元指数/利率）保留两位小数
  if (key === 'sp500' || key === 'nasdaq' || key === 'dow') {
    return Math.round(v).toLocaleString('en-US')
  }
  return v.toFixed(2)
}

function USCard({ item }: { item: USMarketItem }) {
  // 中国习惯：涨红跌绿
  const delta = item.changePct ?? item.change ?? 0
  const up = delta > 0
  const down = delta < 0
  const tone = up
    ? 'text-red-500 dark:text-red-400'
    : down
      ? 'text-green-600 dark:text-green-400'
      : 'text-muted-foreground'
  const Icon = up ? TrendingUp : down ? TrendingDown : Minus

  let changeText = ''
  if (item.key === 'fedfunds') {
    changeText = item.change ? `${item.change > 0 ? '+' : ''}${item.change}bp` : '持平'
  } else if (item.changePct !== null) {
    changeText = `${item.changePct > 0 ? '+' : ''}${item.changePct}%`
  } else {
    changeText = '—'
  }

  return (
    <div className="rounded-lg border border-border/50 bg-background/60 backdrop-blur-sm p-2 sm:p-2.5">
      <div className="flex items-center justify-between mb-1 gap-1">
        <span className="text-[11px] sm:text-xs text-muted-foreground truncate" title={item.symbol}>{item.name}</span>
        <Icon className={`h-3 w-3 shrink-0 ${tone}`} />
      </div>
      <div className="flex items-baseline gap-0.5">
        <span className="text-sm sm:text-[15px] font-semibold tracking-tight tabular-nums whitespace-nowrap">
          {formatValue(item.value, item.key)}{item.unit}
        </span>
      </div>
      <div className="mt-1 flex items-center min-w-0">
        <span className={`text-[11px] sm:text-xs font-medium tabular-nums truncate ${tone}`}>{changeText}</span>
      </div>
    </div>
  )
}

function getCategoryLabel(category: string): string {
  const labels: Record<string, string> = {
    growth: '增长',
    inflation: '通胀',
    employment: '就业',
    trade: '贸易',
    finance: '金融',
    property: '地产',
  }
  return labels[category] || category
}
