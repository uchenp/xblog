import Link from "next/link"
import { ArrowRight, TrendingUp } from "lucide-react"
import { BlogHeader } from "@/components/blog/header"
import { BlogFooter } from "@/components/blog/footer"
import { CompactPostList } from "@/components/blog/compact-post-list"
import { DailyQuote } from "@/components/daily-quote"
import { TagCloud } from "@/components/blog/tag-cloud"
import { MacroDataCards } from "@/components/macro-data-cards"
import { EconomicCalendarWidget } from "@/components/economic-calendar-widget"
import { USMarketFocusWidget } from "@/components/us-market-focus-widget"
import { HeroBackground } from "@/components/hero-background"
import { WorldHeatmap } from "@/components/world-heatmap"
import { MacroSnapshot } from "@/components/macro-snapshot"
import { TreasuryYieldChart } from "@/components/treasury-yield-chart"
import { CollapsibleSection } from "@/components/collapsible-section"
import { getTreasuryYields } from "@/lib/treasury-yields"
import { getUSMarketSnapshot } from "@/lib/us-market-snapshot"
import { getPublishedPosts } from "@/lib/posts"
import { getMacroJson } from "@/lib/macro-data-server"
import { buildEconomicCalendar, getCalendarSummary } from "@/lib/economic-calendar"
import { buildUSMarketEvents, getUSMarketSummary } from "@/lib/us-market-events"

export default async function HomePage() {
  const posts = await getPublishedPosts()
  const recentPosts = posts.slice(0, 6)
  // 服务端读取一次宏观数据，下发给各组件，避免客户端重复 fetch
  const macroData = await getMacroJson()
  // 美股/美元快照用于 Hero 轮播第二页
  const usMarketSnapshot = await getUSMarketSnapshot()
  // 服务端按当前日期推算未来日程，保证 SSR 与客户端渲染一致
  const now = new Date()
  const calendarEvents = buildEconomicCalendar(now)
  const calendarSummary = getCalendarSummary(calendarEvents, now)
  const usMarketEvents = buildUSMarketEvents(now)
  const usMarketSummary = getUSMarketSummary(usMarketEvents, now)
  const treasury = await getTreasuryYields()
  const treasuryLast = treasury?.series[treasury.series.length - 1]

  return (
    <div className="flex min-h-screen flex-col">
      <BlogHeader />

      <main className="flex-1">
        <div className="mx-auto max-w-6xl px-4 py-6 sm:px-6 sm:py-8">
          {/* ===== Hero：紧凑顶部 ===== */}
          <section className="relative mb-6 overflow-hidden rounded-2xl border border-border/40 bg-card/20 px-5 py-6 sm:px-8 sm:py-8">
            <div className="absolute inset-0 -z-10 opacity-70">
              <HeroBackground />
            </div>
            <div className="relative z-10 flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
              <div className="flex flex-col gap-2">
                <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">FelixView</h1>
                <p className="max-w-xl text-sm leading-relaxed text-muted-foreground sm:text-base">
                  聚焦宏观经济数据分析与政策趋势解读，提供全球视野的市场洞察。
                </p>
                <div className="flex flex-wrap gap-4 pt-1">
                  <Link
                    href="/posts"
                    className="inline-flex items-center gap-1.5 text-sm font-medium text-foreground transition-colors hover:text-primary"
                  >
                    阅读全部文章
                    <ArrowRight className="h-4 w-4" />
                  </Link>
                  <Link
                    href="/about"
                    className="inline-flex items-center text-sm text-muted-foreground transition-colors hover:text-foreground"
                  >
                    关于我
                  </Link>
                </div>
              </div>
              {/* 核心指标快照：中国宏观 / 美国市场 两页轮播 */}
              <div className="w-full lg:w-[52%]">
                <MacroSnapshot cnData={macroData} usData={usMarketSnapshot} />
              </div>
            </div>
          </section>

          {/* ===== 名人名句：置于两栏之上 ===== */}
          <div className="mb-5">
            <DailyQuote compact />
          </div>

          {/* ===== 仪表盘两栏 ===== */}
          <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
            {/* 左栏：文章 + 名言 + 标签 */}
            <div className="flex flex-col gap-5 lg:col-span-7">
              <section className="rounded-xl border border-border/50 bg-card/30">
                <div className="flex items-center justify-between border-b border-border/50 px-4 py-3">
                  <div className="flex items-center gap-2">
                    <TrendingUp className="h-4 w-4 text-primary" />
                    <h2 className="text-sm font-semibold">最新文章</h2>
                  </div>
                  <Link
                    href="/posts"
                    className="inline-flex items-center gap-1 text-xs text-muted-foreground transition-colors hover:text-foreground"
                  >
                    查看全部
                    <ArrowRight className="h-3 w-3" />
                  </Link>
                </div>
                <div className="px-2 py-1">
                  <CompactPostList posts={recentPosts} />
                </div>
              </section>

              <TagCloud compact />
            </div>

            {/* 右栏：宏观数据面板（均默认折叠，点击展开） */}
            <div className="flex flex-col gap-3 lg:col-span-5">
              <MacroDataCards initialData={macroData} />
              <EconomicCalendarWidget events={calendarEvents} summary={calendarSummary} />
              <USMarketFocusWidget events={usMarketEvents} summary={usMarketSummary} />
              <WorldHeatmap />
              {/* 美债利率与利差：紧跟全球热力图，默认收起保持首屏紧凑 */}
              <CollapsibleSection
                title="美债利率与利差"
                expandable
                summary={
                  treasuryLast ? (
                    <>
                      2Y {treasuryLast.y2}% · 10Y {treasuryLast.y10}% · 利差{' '}
                      <span className={treasuryLast.spread < 0 ? 'text-red-500' : 'text-violet-500'}>
                        {treasuryLast.spread > 0 ? '+' : ''}{treasuryLast.spread}bp
                        {treasuryLast.spread < 0 ? '（倒挂）' : ''}
                      </span>
                    </>
                  ) : (
                    '2Y / 10Y 收益率走势'
                  )
                }
              >
                <TreasuryYieldChart data={treasury} />
              </CollapsibleSection>
            </div>
          </div>
        </div>
      </main>

      <BlogFooter />
    </div>
  )
}
