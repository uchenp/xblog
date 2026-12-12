'use client'

import { useState, useMemo } from 'react'
import { CalendarDays, Clock, Globe2, Landmark, TrendingUp } from 'lucide-react'
import { CollapsibleSection } from '@/components/collapsible-section'
import {
  type USMarketEvent,
  type USMarketEventCategory,
} from '@/lib/us-market-events'

function formatDisplayDate(dateStr: string): string {
  const date = new Date(`${dateStr}T00:00:00Z`)
  const weekdays = ['周日', '周一', '周二', '周三', '周四', '周五', '周六']
  return `${date.getUTCMonth() + 1}月${date.getUTCDate()}日 ${weekdays[date.getUTCDay()]}`
}

const categoryMeta: Record<USMarketEventCategory, { label: string; icon: typeof Landmark; className: string }> = {
  fomc: {
    label: '美联储',
    icon: Landmark,
    className: 'bg-purple-100 text-purple-700 dark:bg-purple-900/30 dark:text-purple-300',
  },
  employment: {
    label: '就业',
    icon: TrendingUp,
    className: 'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-300',
  },
  inflation: {
    label: '通胀',
    icon: TrendingUp,
    className: 'bg-orange-100 text-orange-700 dark:bg-orange-900/30 dark:text-orange-300',
  },
  growth: {
    label: '增长',
    icon: TrendingUp,
    className: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-300',
  },
  sentiment: {
    label: '信心',
    icon: TrendingUp,
    className: 'bg-sky-100 text-sky-700 dark:bg-sky-900/30 dark:text-sky-300',
  },
  weekly: {
    label: '周度',
    icon: TrendingUp,
    className: 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300',
  },
}

const importanceStyle = {
  high: 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400',
  medium: 'bg-yellow-100 text-yellow-700 dark:bg-yellow-900/30 dark:text-yellow-400',
  low: 'bg-gray-100 text-gray-600 dark:bg-gray-800 dark:text-gray-400',
}

const importanceLabel = { high: '重要', medium: '一般', low: '次要' }

type FilterKey = 'all' | 'fomc' | 'high'

function EventRow({ event }: { event: USMarketEvent }) {
  const meta = categoryMeta[event.category]
  const Icon = meta.icon

  return (
    <div className="grid grid-cols-12 gap-2 py-3 px-4 items-start border-b border-border/50 last:border-0 hover:bg-muted/30 transition-colors">
      <div className="col-span-4 sm:col-span-3">
        <p className="text-xs font-medium text-foreground">{formatDisplayDate(event.date)}</p>
        <p className="text-[10px] text-muted-foreground flex items-center gap-1 mt-0.5">
          <Clock className="h-3 w-3 shrink-0" />
          北京 {event.timeCN}
        </p>
        <p className="text-[10px] text-muted-foreground/70">美东 {event.timeET}</p>
      </div>

      <div className="col-span-8 sm:col-span-6 min-w-0">
        <div className="flex items-center gap-2 flex-wrap">
          <span className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[10px] font-medium ${meta.className}`}>
            <Icon className="h-3 w-3" />
            {meta.label}
          </span>
          {event.period && (
            <span className="text-[10px] text-muted-foreground">{event.period}</span>
          )}
        </div>
        <p className="text-sm font-medium text-foreground mt-1 truncate" title={event.title}>
          {event.title}
        </p>
        <p className="text-[10px] text-muted-foreground truncate" title={event.titleEn}>
          {event.titleEn}
        </p>
      </div>

      <div className="col-span-12 sm:col-span-3 flex sm:justify-end items-center gap-2 mt-1 sm:mt-0 flex-wrap">
        <span className={`inline-flex items-center px-2 py-0.5 rounded text-[10px] font-medium ${importanceStyle[event.importance]}`}>
          {importanceLabel[event.importance]}
        </span>
        <span
          className={`inline-flex items-center px-2 py-0.5 rounded text-[10px] font-medium ${
            event.source === 'official'
              ? 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-300'
              : 'bg-muted text-muted-foreground'
          }`}
          title={event.source === 'official' ? '美联储官方公布日程' : '按常规发布规律推算，以官方日程为准'}
        >
          {event.source === 'official' ? '官方' : '预计'}
        </span>
      </div>
    </div>
  )
}

interface USMarketFocusWidgetProps {
  events: USMarketEvent[]
  summary: string
}

export function USMarketFocusWidget({ events, summary }: USMarketFocusWidgetProps) {
  const [filter, setFilter] = useState<FilterKey>('all')

  const filteredEvents = useMemo(() => {
    return events.filter((e) => {
      if (filter === 'fomc') return e.category === 'fomc'
      if (filter === 'high') return e.importance === 'high'
      return true
    })
  }, [events, filter])

  const filters: { key: FilterKey; label: string }[] = [
    { key: 'all', label: '全部' },
    { key: 'fomc', label: '美联储' },
    { key: 'high', label: '重要' },
  ]

  return (
    <CollapsibleSection
      title="美元与美股焦点"
      summary={summary}
      defaultExpanded={false}
    >
      <div className="flex flex-wrap gap-2 mb-4">
        {filters.map((f) => (
          <button
            key={f.key}
            onClick={() => setFilter(f.key)}
            className={`inline-flex items-center px-3 py-1.5 rounded-lg text-sm font-medium transition-colors ${
              filter === f.key
                ? 'bg-primary text-primary-foreground'
                : 'bg-muted text-muted-foreground hover:bg-muted/80 hover:text-foreground'
            }`}
          >
            {f.label}
          </button>
        ))}
      </div>

      <div className="rounded-xl border border-border/50 overflow-hidden">
        {filteredEvents.map((event) => (
          <EventRow key={event.id} event={event} />
        ))}
        {filteredEvents.length === 0 && (
          <div className="py-10 text-center text-muted-foreground text-sm">
            未来一个月暂无符合条件的事件
          </div>
        )}
      </div>

      <div className="mt-4 flex items-start gap-2 text-xs text-muted-foreground">
        <Globe2 className="h-3.5 w-3.5 shrink-0 mt-0.5" />
        <p>
          时间以北京时间为主，附美东时间参考。「官方」标签为美联储公布的议息日程；
          「预计」标签（含会议纪要与美国数据）按常规发布规律推算，实际时间以官方公布为准。不提供预测数值。
        </p>
      </div>
    </CollapsibleSection>
  )
}
