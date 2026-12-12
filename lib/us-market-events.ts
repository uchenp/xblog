// 美元与美股焦点事件（未来一个月）
// 数据来源分两类：
// 1. FOMC 议息会议与会议纪要：美联储官方公布日程，日期确定（source: 'official'）
// 2. 美国关键宏观数据：按历史常规发布规律推算，仅表示"预计发布"（source: 'estimated'）
// 不提供任何预测数值（forecast/actual），避免编造金融数据。

export type USMarketEventCategory =
  | 'fomc'
  | 'employment'
  | 'inflation'
  | 'growth'
  | 'sentiment'
  | 'weekly'

export interface USMarketEvent {
  id: string
  date: string // 美东发布日 YYYY-MM-DD
  timeET: string // 美东时间 HH:MM
  timeCN: string // 北京时间，跨日带"次日"前缀
  category: USMarketEventCategory
  title: string
  titleEn: string
  importance: 'high' | 'medium' | 'low'
  source: 'official' | 'estimated'
  period?: string // 数据所属期间
}

// 美联储官方 FOMC 议息会议"决议日"（会议第二天，14:00 ET 发布声明）
// 来源：federalreserve.gov 官方公告（2024-08-09 公告含 2025/2026，2026-11-12 公告含 2027）
const FOMC_DECISION_DATES = [
  '2026-01-28', '2026-03-18', '2026-04-29', '2026-06-17',
  '2026-07-29', '2026-09-16', '2026-10-28', '2026-12-09',
  '2027-01-27', '2027-03-17', '2027-04-28', '2027-06-09',
  '2027-07-28', '2027-09-15', '2027-10-27', '2027-11-17',
]

interface DataRule {
  id: string
  title: string
  titleEn: string
  category: USMarketEventCategory
  importance: USMarketEvent['importance']
  timeET: string
  // 数据所属月 -> 发布月偏移（通常为次月 +1）
  releaseOffset: number
  releaseDay: number | 'firstFriday' | 'firstBusinessDay'
  periodLabel: (year: number, month: number) => string
  dataMonths?: number[]
}

const monthPeriod = (year: number, month: number) => `${year}年${month + 1}月`
const quarterPeriod = (year: number, month: number) =>
  `${year}年Q${Math.floor(month / 3) + 1}`
const QUARTER_END_MONTHS = [2, 5, 8, 11]

// 常规发布规律：日期取历史常见区间，仅用于推算"预计发布日"
const DATA_RULES: DataRule[] = [
  {
    id: 'nfp', title: '非农就业报告', titleEn: 'Nonfarm Payrolls',
    category: 'employment', importance: 'high', timeET: '08:30',
    releaseOffset: 1, releaseDay: 'firstFriday', periodLabel: monthPeriod,
  },
  {
    id: 'cpi', title: 'CPI 消费者物价指数', titleEn: 'Consumer Price Index',
    category: 'inflation', importance: 'high', timeET: '08:30',
    releaseOffset: 1, releaseDay: 12, periodLabel: monthPeriod,
  },
  {
    id: 'ppi', title: 'PPI 生产者物价指数', titleEn: 'Producer Price Index',
    category: 'inflation', importance: 'medium', timeET: '08:30',
    releaseOffset: 1, releaseDay: 15, periodLabel: monthPeriod,
  },
  {
    id: 'pce', title: 'PCE 物价指数', titleEn: 'Core PCE Price Index',
    category: 'inflation', importance: 'high', timeET: '08:30',
    releaseOffset: 1, releaseDay: 28, periodLabel: monthPeriod,
  },
  {
    id: 'retail', title: '零售销售', titleEn: 'Retail Sales',
    category: 'growth', importance: 'medium', timeET: '08:30',
    releaseOffset: 1, releaseDay: 16, periodLabel: monthPeriod,
  },
  {
    id: 'gdp', title: 'GDP 增速', titleEn: 'GDP Growth',
    category: 'growth', importance: 'high', timeET: '08:30',
    releaseOffset: 1, releaseDay: 27, dataMonths: QUARTER_END_MONTHS, periodLabel: quarterPeriod,
  },
  {
    id: 'ism', title: 'ISM 制造业 PMI', titleEn: 'ISM Manufacturing PMI',
    category: 'growth', importance: 'medium', timeET: '10:00',
    releaseOffset: 0, releaseDay: 'firstBusinessDay', periodLabel: monthPeriod,
  },
  {
    id: 'umich', title: '密歇根消费者信心', titleEn: 'Michigan Consumer Sentiment',
    category: 'sentiment', importance: 'low', timeET: '10:00',
    releaseOffset: 0, releaseDay: 13, periodLabel: monthPeriod,
  },
]

function daysInMonth(year: number, month: number): number {
  return new Date(Date.UTC(year, month + 1, 0)).getUTCDate()
}

function resolveReleaseDay(year: number, month: number, day: DataRule['releaseDay']): number {
  const last = daysInMonth(year, month)
  if (day === 'firstFriday') {
    const firstWeekday = new Date(Date.UTC(year, month, 1)).getUTCDay()
    let resolved = 1 + ((5 - firstWeekday + 7) % 7)
    // 元旦当天 BLS 顺延一周（如 2027-01-01 的 12 月非农顺延至 01-08）
    if (month === 0 && resolved === 1) resolved += 7
    return Math.min(resolved, last)
  }
  if (day === 'firstBusinessDay') {
    const firstWeekday = new Date(Date.UTC(year, month, 1)).getUTCDay()
    const offset = firstWeekday === 0 ? 1 : firstWeekday === 6 ? 2 : 0
    return 1 + offset
  }
  return Math.min(day, last)
}

function isoFromUTC(year: number, month: number, day: number): string {
  return new Date(Date.UTC(year, month, day)).toISOString().slice(0, 10)
}

function addDays(dateStr: string, days: number): string {
  const date = new Date(`${dateStr}T00:00:00Z`)
  date.setUTCDate(date.getUTCDate() + days)
  return date.toISOString().slice(0, 10)
}

// 美国夏令时：3 月第二个周日 ~ 11 月第一个周日
function isUSDaylightSaving(dateStr: string): boolean {
  const [year, month, day] = dateStr.split('-').map(Number)
  const secondSundayMarch = (() => {
    const first = new Date(Date.UTC(year, 2, 1)).getUTCDay()
    return 1 + ((0 - first + 7) % 7) + 7
  })()
  const firstSundayNovember = (() => {
    const first = new Date(Date.UTC(year, 10, 1)).getUTCDay()
    return 1 + ((0 - first + 7) % 7)
  })()
  const current = month * 100 + day
  return current > 2 * 100 + secondSundayMarch && current < 11 * 100 + firstSundayNovember
}

// 美东时间转北京时间（冬令时 +13h，夏令时 +12h）
function toBeijingTime(dateStr: string, timeET: string): string {
  const [hour, minute] = timeET.split(':').map(Number)
  const offset = isUSDaylightSaving(dateStr) ? 12 : 13
  const total = hour + offset
  const nextDay = total >= 24
  const beijingHour = total % 24
  const time = `${String(beijingHour).padStart(2, '0')}:${String(minute).padStart(2, '0')}`
  return `${nextDay ? '次日 ' : ''}${time}`
}

/**
 * 生成未来一个月（默认 31 天）的美元/美股焦点事件。
 * @param referenceDate 参考日期（服务端当前时间），保证 SSR 与客户端一致
 */
export function buildUSMarketEvents(referenceDate: Date, daysAhead = 31): USMarketEvent[] {
  const start = referenceDate.toISOString().slice(0, 10)
  const endDate = new Date(referenceDate)
  endDate.setUTCDate(endDate.getUTCDate() + daysAhead)
  const end = endDate.toISOString().slice(0, 10)

  const inWindow = (date: string) => date >= start && date <= end
  const events: USMarketEvent[] = []

  // FOMC 决议（官方日程）
  for (const decisionDate of FOMC_DECISION_DATES) {
    if (inWindow(decisionDate)) {
      events.push({
        id: `fomc-decision-${decisionDate}`,
        date: decisionDate,
        timeET: '14:00',
        timeCN: toBeijingTime(decisionDate, '14:00'),
        category: 'fomc',
        title: 'FOMC 利率决议 + 鲍威尔发布会',
        titleEn: 'FOMC Rate Decision & Press Conference',
        importance: 'high',
        source: 'official',
      })
    }
    // 会议纪要：惯例为决议后约三周公布，属推算日期，标注"预计"
    const minutesDate = addDays(decisionDate, 21)
    if (inWindow(minutesDate)) {
      events.push({
        id: `fomc-minutes-${decisionDate}`,
        date: minutesDate,
        timeET: '14:00',
        timeCN: toBeijingTime(minutesDate, '14:00'),
        category: 'fomc',
        title: 'FOMC 会议纪要',
        titleEn: 'FOMC Meeting Minutes',
        importance: 'medium',
        source: 'estimated',
      })
    }
  }

  // 每周四初请失业金（常规固定日程）
  const cursor = new Date(`${start}T00:00:00Z`)
  for (let i = 0; i <= daysAhead; i++) {
    const date = cursor.toISOString().slice(0, 10)
    if (new Date(`${date}T00:00:00Z`).getUTCDay() === 4) {
      events.push({
        id: `jobless-${date}`,
        date,
        timeET: '08:30',
        timeCN: toBeijingTime(date, '08:30'),
        category: 'weekly',
        title: '初请失业金人数',
        titleEn: 'Initial Jobless Claims',
        importance: 'low',
        source: 'estimated',
      })
    }
    cursor.setUTCDate(cursor.getUTCDate() + 1)
  }

  // 关键宏观数据（规律推算）
  for (let i = 0; i <= 3; i++) {
    const dataDate = dataDateFor(referenceDate, i)
    for (const rule of DATA_RULES) {
      if (rule.dataMonths && !rule.dataMonths.includes(dataDate.getUTCMonth())) continue
      const releaseBase = new Date(Date.UTC(dataDate.getUTCFullYear(), dataDate.getUTCMonth() + rule.releaseOffset, 1))
      const year = releaseBase.getUTCFullYear()
      const month = releaseBase.getUTCMonth()
      const day = resolveReleaseDay(year, month, rule.releaseDay)
      const date = isoFromUTC(year, month, day)
      if (!inWindow(date)) continue

      events.push({
        id: `${rule.id}-${dataDate.getUTCFullYear()}-${dataDate.getUTCMonth()}`,
        date,
        timeET: rule.timeET,
        timeCN: toBeijingTime(date, rule.timeET),
        category: rule.category,
        title: rule.title,
        titleEn: rule.titleEn,
        importance: rule.importance,
        source: 'estimated',
        period: rule.periodLabel(dataDate.getUTCFullYear(), dataDate.getUTCMonth()),
      })
    }
  }

  return events.sort((a, b) => a.date.localeCompare(b.date) || a.timeET.localeCompare(b.timeET))
}

// 数据期从参考月的上个月开始
function dataDateFor(referenceDate: Date, offset: number): Date {
  const date = new Date(Date.UTC(referenceDate.getUTCFullYear(), referenceDate.getUTCMonth() - 1, 1))
  date.setUTCMonth(date.getUTCMonth() + offset)
  return date
}

export function getUSMarketSummary(events: USMarketEvent[], referenceDate: Date): string {
  const start = referenceDate.toISOString().slice(0, 10)
  const weekLater = new Date(referenceDate)
  weekLater.setUTCDate(weekLater.getUTCDate() + 7)
  const end = weekLater.toISOString().slice(0, 10)

  const upcoming = events
    .filter((e) => e.date >= start && e.date <= end)
    .sort((a, b) => {
      const order = { high: 0, medium: 1, low: 2 }
      if (order[a.importance] !== order[b.importance]) return order[a.importance] - order[b.importance]
      return a.date.localeCompare(b.date)
    })
    .slice(0, 3)

  if (upcoming.length === 0) return '暂无近期事件'

  return upcoming
    .map((e) => {
      const [, month, day] = e.date.split('-')
      return `${Number(month)}月${Number(day)}日 ${e.title}`
    })
    .join(' · ')
}
