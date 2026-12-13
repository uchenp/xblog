import Link from "next/link"
import { format } from "date-fns"
import { zhCN } from "date-fns/locale"
import { Clock, ArrowUpRight } from "lucide-react"
import type { Post } from "@/lib/posts"

interface CompactPostListProps {
  posts: Post[]
}

/** 紧凑版文章列表：每行一条，用于首页仪表盘，显著节省垂直空间 */
export function CompactPostList({ posts }: CompactPostListProps) {
  if (posts.length === 0) {
    return (
      <div className="flex h-32 items-center justify-center text-sm text-muted-foreground">
        暂无文章
      </div>
    )
  }

  return (
    <ul className="divide-y divide-border/50">
      {posts.map((post) => (
        <li key={post.slug}>
          <Link
            href={`/posts/${post.slug}`}
            className="group flex items-center gap-3 rounded-md px-2 py-2.5 transition-colors hover:bg-muted/50"
          >
            <time className="w-14 shrink-0 text-[11px] tabular-nums text-muted-foreground">
              {format(new Date(post.publishedAt), "M月d日", { locale: zhCN })}
            </time>
            <div className="min-w-0 flex-1">
              <h3 className="truncate text-sm font-medium leading-snug text-foreground transition-colors group-hover:text-primary">
                {post.title}
              </h3>
              <div className="mt-0.5 flex items-center gap-2 text-[11px] text-muted-foreground">
                {post.categories?.[0] && <span>{post.categories[0]}</span>}
                {post.categories?.[0] && post.tags?.[0] && <span>·</span>}
                {post.tags?.[0] && <span>#{post.tags[0]}</span>}
                <span>·</span>
                <span className="inline-flex items-center gap-0.5">
                  <Clock className="h-2.5 w-2.5" />
                  {post.readingTime || 1} 分钟
                </span>
              </div>
            </div>
            <ArrowUpRight className="h-4 w-4 shrink-0 text-muted-foreground/50 transition-all group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-primary" />
          </Link>
        </li>
      ))}
    </ul>
  )
}
