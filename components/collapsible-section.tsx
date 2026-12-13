'use client'

import { useState, useId } from 'react'
import { ChevronDown, ChevronUp, Maximize2 } from 'lucide-react'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'

interface CollapsibleSectionProps {
  title: string
  summary: React.ReactNode
  children: React.ReactNode
  defaultExpanded?: boolean
  /** 为 true 时标题栏显示全屏按钮，点击后弹窗大图展示 */
  expandable?: boolean
}

export function CollapsibleSection({
  title,
  summary,
  children,
  defaultExpanded = false,
  expandable = false,
}: CollapsibleSectionProps) {
  const [expanded, setExpanded] = useState(defaultExpanded)
  const [fullscreen, setFullscreen] = useState(false)
  const contentId = useId()

  return (
    <>
      <div className="rounded-xl border border-border/50 bg-card/30 overflow-hidden">
        {/* 头部 - 始终可见 */}
        <div className="w-full flex items-center justify-between px-5 py-4 text-left hover:bg-card/50 transition-colors">
          <button
            type="button"
            onClick={() => setExpanded(!expanded)}
            className="flex items-center gap-3 min-w-0 flex-1 text-left cursor-pointer"
            aria-expanded={expanded}
            aria-controls={contentId}
          >
            <h3 className="text-base font-semibold text-foreground shrink-0 whitespace-nowrap">{title}</h3>
            <div className="text-sm text-muted-foreground truncate min-w-0">{summary}</div>
          </button>
          <div className="flex items-center gap-2 shrink-0 ml-3">
            {expandable && (
              <button
                type="button"
                onClick={() => setFullscreen(true)}
                className="p-1 rounded-md text-muted-foreground hover:text-foreground hover:bg-background/80 transition-colors cursor-pointer"
                aria-label="全屏查看"
                title="全屏查看"
              >
                <Maximize2 className="h-4 w-4" />
              </button>
            )}
            <button
              type="button"
              onClick={() => setExpanded(!expanded)}
              className="flex items-center gap-2 cursor-pointer"
              aria-label={expanded ? '收起' : '展开'}
            >
              <span className="text-xs text-muted-foreground">
                {expanded ? '收起' : '展开'}
              </span>
              <div className="transition-transform duration-300 ease-out">
                {expanded ? (
                  <ChevronUp className="h-4 w-4 text-muted-foreground" />
                ) : (
                  <ChevronDown className="h-4 w-4 text-muted-foreground" />
                )}
              </div>
            </button>
          </div>
        </div>

        {/* 内容 - 可折叠动画 */}
        <div
          id={contentId}
          className="grid transition-all duration-300 ease-out"
          style={{
            gridTemplateRows: expanded ? '1fr' : '0fr',
          }}
        >
          <div className="overflow-hidden">
            <div className="border-t border-border/50 px-5 py-5">
              {children}
            </div>
          </div>
        </div>
      </div>

      {/* 全屏弹窗：复用同一份内容，在大尺寸容器中渲染 */}
      {expandable && (
        <Dialog open={fullscreen} onOpenChange={setFullscreen}>
          <DialogContent className="max-w-5xl sm:max-w-5xl max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>{title}</DialogTitle>
            </DialogHeader>
            <div className="pt-2">
              {children}
            </div>
          </DialogContent>
        </Dialog>
      )}
    </>
  )
}
