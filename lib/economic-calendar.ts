// 全球经济数据发布日历
// 说明：这里保存的是各指标的"常规发布规律"，具体日程由 buildEconomicCalendar()
// 按参考日期动态推算。推算结果仅表示"预计发布"，以各国统计机构官方日程为准。
// 不提供预测数值（forecast/actual），避免编造数据。

export interface EconomicEvent {
  id: string
  date: string // YYYY-MM-DD（预计发布日期）
  time: string // HH:MM，当地时间
  country: 'CN' | 'US' | 'EU' | 'JP' | 'UK'
  countryName: string
  indicator: string
  indicatorEn: string
  period: string // 数据所属期间
  importance: 'high' | 'medium' | 'low'
  previous?: string
  forecast?: string
  actual?: string
  unit: string
  estimated: boolean // 是否为例行推算的预计发布日期
}

type ReleaseDay = number | 'lastDay' | 'firstFriday'

interface EventRule {
  id: string
  country: EconomicEvent['country']
  countryName: string
  indicator: string
  indicatorEn: string
  importance: EconomicEvent['importance']
  unit: string
  time: string
  // 数据所属月 -> 发布月偏移（月度指标通常为次月，即 +1；PMI 当月发布即 0）
  releaseOffset: number
  releaseDay: ReleaseDay
  // 仅在这些数据月发布（用于季度指标，月份为 0-11）
  dataMonths?: number[]
  periodLabel: (year: number, month: number) => string
}

const monthPeriod = (year: number, month: number) => `${year}年${month + 1}月`

const quarterPeriod = (year: number, month: number) => {
  const quarter = Math.floor(month / 3) + 1
  return `${year}年Q${quarter}`
}

const QUARTER_END_MONTHS = [2, 5, 8, 11]

// 常规发布规律：日期取历史常见区间，仅用于推算"预计发布日"
const EVENT_RULES: EventRule[] = [
  // 中国
  {
    id: 'cn-gdp', country: 'CN', countryName: '中国',
    indicator: 'GDP 增速', indicatorEn: 'GDP Growth',
    importance: 'high', unit: '%', time: '10:00',
    releaseOffset: 1, releaseDay: 16, dataMonths: QUARTER_END_MONTHS, periodLabel: quarterPeriod,
  },
  {
    id: 'cn-pmi', country: 'CN', countryName: '中国',
    indicator: '制造业 PMI', indicatorEn: 'Manufacturing PMI',
    importance: 'high', unit: '', time: '09:00',
    releaseOffset: 0, releaseDay: 'lastDay', periodLabel: monthPeriod,
  },
  {
    id: 'cn-cpi', country: 'CN', countryName: '中国',
    indicator: 'CPI', indicatorEn: 'CPI',
    importance: 'medium', unit: '%', time: '09:30',
    releaseOffset: 1, releaseDay: 9, periodLabel: monthPeriod,
  },
  {
    id: 'cn-ppi', country: 'CN', countryName: '中国',
    indicator: 'PPI', indicatorEn: 'PPI',
    importance: 'medium', unit: '%', time: '09:30',
    releaseOffset: 1, releaseDay: 9, periodLabel: monthPeriod,
  },
  {
    id: 'cn-trade', country: 'CN', countryName: '中国',
    indicator: '进出口数据', indicatorEn: 'Trade Balance',
    importance: 'medium', unit: '', time: '10:00',
    releaseOffset: 1, releaseDay: 7, periodLabel: monthPeriod,
  },
  {
    id: 'cn-activity', country: 'CN', countryName: '中国',
    indicator: '工业增加值 / 社零 / 固投', indicatorEn: 'Industrial Production / Retail Sales / FAI',
    importance: 'high', unit: '%', time: '10:00',
    releaseOffset: 1, releaseDay: 15, periodLabel: monthPeriod,
  },
  {
    id: 'cn-credit', country: 'CN', countryName: '中国',
    indicator: '社融 / M2', indicatorEn: 'TSF / M2',
    importance: 'medium', unit: '', time: '15:00',
    releaseOffset: 1, releaseDay: 11, periodLabel: monthPeriod,
  },
  // 美国
  {
    id: 'us-nfp', country: 'US', countryName: '美国',
    indicator: '非农就业', indicatorEn: 'Non-Farm Payrolls',
    importance: 'high', unit: '', time: '20:30',
    releaseOffset: 1, releaseDay: 'firstFriday', periodLabel: monthPeriod,
  },
  {
    id: 'us-cpi', country: 'US', countryName: '美国',
    indicator: 'CPI', indicatorEn: 'CPI',
    importance: 'high', unit: '%', time: '20:30',
    releaseOffset: 1, releaseDay: 12, periodLabel: monthPeriod,
  },
  {
    id: 'us-retail', country: 'US', countryName: '美国',
    indicator: '零售销售', indicatorEn: 'Retail Sales',
    importance: 'medium', unit: '%', time: '20:30',
    releaseOffset: 1, releaseDay: 16, periodLabel: monthPeriod,
  },
  {
    id: 'us-gdp', country: 'US', countryName: '美国',
    indicator: 'GDP 初值', indicatorEn: 'GDP Advance',
    importance: 'high', unit: '%', time: '20:30',
    releaseOffset: 1, releaseDay: 'lastDay', dataMonths: QUARTER_END_MONTHS, periodLabel: quarterPeriod,
  },
  // 欧元区
  {
    id: 'eu-hicp', country: 'EU', countryName: '欧元区',
    indicator: '调和 CPI', indicatorEn: 'HICP',
    importance: 'high', unit: '%', time: '17:00',
    releaseOffset: 1, releaseDay: 17, periodLabel: monthPeriod,
  },
  {
    id: 'eu-gdp', country: 'EU', countryName: '欧元区',
    indicator: 'GDP', indicatorEn: 'GDP',
    importance: 'high', unit: '%', time: '17:00',
    releaseOffset: 1, releaseDay: 30, dataMonths: QUARTER_END_MONTHS, periodLabel: quarterPeriod,
  },
  // 日本
  {
    id: 'jp-cpi', country: 'JP', countryName: '日本',
    indicator: '核心 CPI', indicatorEn: 'Core CPI',
    importance: 'medium', unit: '%', time: '07:30',
    releaseOffset: 1, releaseDay: 22, periodLabel: monthPeriod,
  },
]

function daysInMonth(year: number, month: number): number {
  return new Date(Date.UTC(year, month + 1, 0)).getUTCDate()
}

function releaseDateFor(year: number, month: number, day: ReleaseDay): string {
  let resolvedDay: number
  if (day === 'lastDay') {
    resolvedDay = daysInMonth(year, month)
  } else if (day === 'firstFriday') {
    const firstWeekday = new Date(Date.UTC(year, month, 1)).getUTCDay()
    resolvedDay = 1 + ((5 - firstWeekday + 7) % 7)
  } else {
    resolvedDay = Math.min(day, daysInMonth(year, month))
  }
  return new Date(Date.UTC(year, month, resolvedDay)).toISOString().slice(0, 10)
}

/**
 * 按常规发布规律推算未来日程。
 * @param referenceDate 参考日期（服务端当前时间），保证 SSR 与客户端一致
 * @param monthsAhead 覆盖未来多少个月，默认 4 个月
 */
export function buildEconomicCalendar(referenceDate: Date, monthsAhead = 4): EconomicEvent[] {
  const today = referenceDate.toISOString().slice(0, 10)
  const windowEnd = new Date(referenceDate)
  windowEnd.setUTCMonth(windowEnd.getUTCMonth() + monthsAhead)
  const endStr = windowEnd.toISOString().slice(0, 10)

  const events: EconomicEvent[] = []
  // 数据期从参考月的上个月开始，向前覆盖 monthsAhead + 1 个月
  const start = new Date(Date.UTC(referenceDate.getUTCFullYear(), referenceDate.getUTCMonth() - 1, 1))

  for (let i = 0; i <= monthsAhead + 1; i++) {
    const dataDate = new Date(start)
    dataDate.setUTCMonth(start.getUTCMonth() + i)
    const dataYear = dataDate.getUTCFullYear()
    const dataMonth = dataDate.getUTCMonth()

    for (const rule of EVENT_RULES) {
      if (rule.dataMonths && !rule.dataMonths.includes(dataMonth)) continue

      const releaseMonthDate = new Date(Date.UTC(dataYear, dataMonth + rule.releaseOffset, 1))
      const date = releaseDateFor(
        releaseMonthDate.getUTCFullYear(),
        releaseMonthDate.getUTCMonth(),
        rule.releaseDay,
      )
      if (date < today || date > endStr) continue

      events.push({
        id: `${rule.id}-${dataYear}-${dataMonth}`,
        date,
        time: rule.time,
        country: rule.country,
        countryName: rule.countryName,
        indicator: rule.indicator,
        indicatorEn: rule.indicatorEn,
        period: rule.periodLabel(dataYear, dataMonth),
        importance: rule.importance,
        unit: rule.unit,
        estimated: true,
      })
    }
  }

  return events.sort((a, b) => a.date.localeCompare(b.date) || a.time.localeCompare(b.time))
}

// 获取国家标签样式
export function getCountryStyle(country: EconomicEvent['country']) {
  const styles: Record<EconomicEvent['country'], { bg: string; text: string; flag: string }> = {
    CN: { bg: 'bg-red-100 dark:bg-red-900/30', text: 'text-red-800 dark:text-red-300', flag: '🇨🇳' },
    US: { bg: 'bg-blue-100 dark:bg-blue-900/30', text: 'text-blue-800 dark:text-blue-300', flag: '🇺🇸' },
    EU: { bg: 'bg-indigo-100 dark:bg-indigo-900/30', text: 'text-indigo-800 dark:text-indigo-300', flag: '🇪🇺' },
    JP: { bg: 'bg-pink-100 dark:bg-pink-900/30', text: 'text-pink-800 dark:text-pink-300', flag: '🇯🇵' },
    UK: { bg: 'bg-purple-100 dark:bg-purple-900/30', text: 'text-purple-800 dark:text-purple-300', flag: '🇬🇧' },
  }
  return styles[country]
}

// 获取重要程度标签
export function getImportanceLabel(importance: EconomicEvent['importance']): string {
  const labels = { high: '重要', medium: '一般', low: '次要' }
  return labels[importance]
}

export function getImportanceStyle(importance: EconomicEvent['importance']): string {
  const styles = {
    high: 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400',
    medium: 'bg-yellow-100 text-yellow-700 dark:bg-yellow-900/30 dark:text-yellow-400',
    low: 'bg-gray-100 text-gray-600 dark:bg-gray-800 dark:text-gray-400',
  }
  return styles[importance]
}

// 动态摘要：未来 7 天内最重要的 2-3 项数据
export function getCalendarSummary(events: EconomicEvent[], referenceDate: Date): string {
  const todayStr = referenceDate.toISOString().slice(0, 10)
  const weekLater = new Date(referenceDate)
  weekLater.setUTCDate(weekLater.getUTCDate() + 7)
  const weekLaterStr = weekLater.toISOString().slice(0, 10)

  const upcoming = events
    .filter((e) => e.date >= todayStr && e.date <= weekLaterStr)
    .sort((a, b) => {
      const importanceOrder = { high: 0, medium: 1, low: 2 }
      if (importanceOrder[a.importance] !== importanceOrder[b.importance]) {
        return importanceOrder[a.importance] - importanceOrder[b.importance]
      }
      return a.date.localeCompare(b.date) || a.time.localeCompare(b.time)
    })
    .slice(0, 3)

  if (upcoming.length === 0) return '暂无近期数据'

  return upcoming
    .map((e) => {
      const [, month, day] = e.date.split('-')
      return `${Number(month)}月${Number(day)}日 ${e.indicator}`
    })
    .join(' · ')
}
