'use client'

import {
  CartesianGrid,
  ComposedChart,
  Line,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import type { TreasuryPoint, TreasuryYieldsData } from '@/lib/treasury-yields'

const COLOR_2Y = '#2563eb' // 蓝
const COLOR_10Y = '#e8930c' // 橙
const COLOR_SPREAD = '#7c3aed' // 紫（正利差）
const COLOR_INVERTED = '#c0392b' // 暗红（倒挂）

interface TooltipEntry {
  dataKey?: string | number
  value?: number | string
  color?: string
  name?: string
}

function ChartTooltip({
  active,
  payload,
  label,
}: {
  active?: boolean
  payload?: TooltipEntry[]
  label?: string
}) {
  if (!active || !payload?.length) return null
  // 去掉桥接点的 ~0 后缀，避免 Tooltip 显示内部标记
  const cleanLabel = label?.replace(/~0$/, '')
  const get = (key: string) => payload.find((p) => p.dataKey === key)?.value
  const y2 = get('y2')
  const y10 = get('y10')
  const spread = get('spread')
  return (
    <div className="rounded-lg border border-border/60 bg-popover/95 px-3 py-2 text-xs shadow-lg backdrop-blur">
      <div className="mb-1.5 font-semibold text-foreground">{cleanLabel}</div>
      <div className="space-y-1">
        <div className="flex items-center justify-between gap-6">
          <span className="flex items-center gap-1.5 text-muted-foreground">
            <i className="h-2 w-2 rounded-full" style={{ background: COLOR_2Y }} />2Y 收益率
          </span>
          <span className="font-medium tabular-nums text-foreground">{y2 != null ? `${y2}%` : '-'}</span>
        </div>
        <div className="flex items-center justify-between gap-6">
          <span className="flex items-center gap-1.5 text-muted-foreground">
            <i className="h-2 w-2 rounded-full" style={{ background: COLOR_10Y }} />10Y 收益率
          </span>
          <span className="font-medium tabular-nums text-foreground">{y10 != null ? `${y10}%` : '-'}</span>
        </div>
        <div className="flex items-center justify-between gap-6 border-t border-border/40 pt-1">
          <span className="flex items-center gap-1.5 text-muted-foreground">
            <i
              className="h-2 w-2 rounded-full"
              style={{ background: Number(spread) < 0 ? COLOR_INVERTED : COLOR_SPREAD }}
            />
            利差 (10Y-2Y)
          </span>
          <span
            className="font-semibold tabular-nums"
            style={{ color: Number(spread) < 0 ? COLOR_INVERTED : COLOR_SPREAD }}
          >
            {spread != null ? `${Number(spread) > 0 ? '+' : ''}${spread}bp` : '-'}
          </span>
        </div>
      </div>
    </div>
  )
}

export function TreasuryYieldChart({ data }: { data: TreasuryYieldsData | null }) {
  if (!data || !data.series.length) {
    return (
      <div className="flex h-64 items-center justify-center text-sm text-muted-foreground">
        暂无收益率数据
      </div>
    )
  }

  const series: TreasuryPoint[] = data.series
  const last = series[series.length - 1]
  const inverted = last.spread < 0

  // X 轴刻度：每年显示一个年份标签
  const ticks = series
    .filter((p, i) => p.month.slice(5) === '01' || i === 0)
    .map((p) => p.month)

  // 利差在 0bp 处由正转负（或反向）时，两条分色线会断开。
  // 在符号翻转处插入 spread=0 的桥接点，让紫线与暗红线在零轴上衔接。
  const chartData: TreasuryPoint[] = []
  for (let i = 0; i < series.length; i++) {
    const cur = series[i]
    chartData.push(cur)
    const next = series[i + 1]
    if (next && (cur.spread >= 0) !== (next.spread >= 0)) {
      chartData.push({
        ...cur,
        month: `${next.month}~0`, // 唯一值，保证成为独立刻度；Tooltip 中会去掉后缀
        spread: 0,
        spreadPos: 0,
        spreadNeg: 0,
      })
    }
  }

  return (
    <div className="space-y-3">
      {/* 顶部图例 + 最新读数 */}
      <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-2">
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-muted-foreground">
          <span className="flex items-center gap-1.5">
            <i className="h-2.5 w-2.5 rounded-sm" style={{ background: COLOR_2Y }} />
            2Y 收益率（左轴 %）
          </span>
          <span className="flex items-center gap-1.5">
            <i className="h-2.5 w-2.5 rounded-sm" style={{ background: COLOR_10Y }} />
            10Y 收益率（左轴 %）
          </span>
          <span className="flex items-center gap-1.5">
            <i className="h-2.5 w-2.5 rounded-sm" style={{ background: COLOR_SPREAD }} />
            利差（右轴 bp）
          </span>
          <span className="flex items-center gap-1.5">
            <i className="h-0 w-3 border-t border-dashed border-muted-foreground" />
            零轴
          </span>
        </div>
        <div className="text-xs text-muted-foreground">
          最新 {last.month}：2Y <span style={{ color: COLOR_2Y }} className="font-medium tabular-nums">{last.y2}%</span>
          {' · '}10Y <span style={{ color: COLOR_10Y }} className="font-medium tabular-nums">{last.y10}%</span>
          {' · '}利差{' '}
          <span style={{ color: inverted ? COLOR_INVERTED : COLOR_SPREAD }} className="font-semibold tabular-nums">
            {last.spread > 0 ? '+' : ''}{last.spread}bp {inverted ? '（倒挂）' : ''}
          </span>
        </div>
      </div>

      {/* 图表主体 */}
      <div className="h-[320px] w-full sm:h-[360px]">
        <ResponsiveContainer width="100%" height="100%">
          <ComposedChart data={chartData} margin={{ top: 8, right: 8, bottom: 4, left: 0 }}>
            <CartesianGrid stroke="hsl(var(--border))" strokeOpacity={0.5} vertical={false} />
            <XAxis
              dataKey="month"
              ticks={ticks}
              tickFormatter={(v: string) => v.slice(0, 4)}
              tick={{ fontSize: 11, fill: 'hsl(var(--muted-foreground))' }}
              axisLine={{ stroke: 'hsl(var(--border))' }}
              tickLine={false}
              minTickGap={16}
            />
            <YAxis
              yAxisId="yield"
              orientation="left"
              domain={[0, 5.5]}
              ticks={[0, 1, 2, 3, 4, 5]}
              tickFormatter={(v: number) => `${v}%`}
              tick={{ fontSize: 11, fill: 'hsl(var(--muted-foreground))' }}
              axisLine={false}
              tickLine={false}
              width={44}
            />
            <YAxis
              yAxisId="spread"
              orientation="right"
              domain={[-125, 175]}
              ticks={[-100, -50, 0, 50, 100, 150]}
              tickFormatter={(v: number) => `${v}bp`}
              tick={{ fontSize: 11, fill: 'hsl(var(--muted-foreground))' }}
              axisLine={false}
              tickLine={false}
              width={52}
            />
            <Tooltip content={<ChartTooltip />} />
            {/* 零轴：对应右轴 0bp */}
            <ReferenceLine y={0} yAxisId="spread" stroke="hsl(var(--muted-foreground))" strokeDasharray="4 4" strokeOpacity={0.6} />
            {/* 利差：正值紫色、负值暗红，分段绘制 */}
            <Line
              yAxisId="spread"
              type="monotone"
              dataKey="spreadPos"
              stroke={COLOR_SPREAD}
              strokeWidth={2}
              dot={false}
              activeDot={{ r: 3 }}
              isAnimationActive={false}
              connectNulls={false}
              name="利差"
            />
            <Line
              yAxisId="spread"
              type="monotone"
              dataKey="spreadNeg"
              stroke={COLOR_INVERTED}
              strokeWidth={2}
              dot={false}
              activeDot={{ r: 3 }}
              isAnimationActive={false}
              connectNulls={false}
              name="倒挂"
            />
            {/* 收益率：蓝 2Y / 橙 10Y */}
            <Line
              yAxisId="yield"
              type="monotone"
              dataKey="y2"
              stroke={COLOR_2Y}
              strokeWidth={1.8}
              dot={false}
              activeDot={{ r: 3 }}
              isAnimationActive={false}
              name="2Y 收益率"
            />
            <Line
              yAxisId="yield"
              type="monotone"
              dataKey="y10"
              stroke={COLOR_10Y}
              strokeWidth={1.8}
              dot={false}
              activeDot={{ r: 3 }}
              isAnimationActive={false}
              name="10Y 收益率"
            />
          </ComposedChart>
        </ResponsiveContainer>
      </div>

      {/* 读法说明 */}
      <div className="space-y-1 text-[11px] leading-relaxed text-muted-foreground">
        <p>
          读法：蓝线（2Y）与橙线（10Y）的间距即利差；间距收窄＝曲线趋平，橙线跌破蓝线＝倒挂（利差转负、曲线转红）。
        </p>
        <p>
          注：右轴刻度独立，利差数值请以右轴（紫／红线）为准，两轴视觉高度差不可直接读数。数据为月度均值，来源 FRED 官方 DGS2／DGS10，原始数据截至 {data.meta.updatedAt}。
        </p>
      </div>
    </div>
  )
}
