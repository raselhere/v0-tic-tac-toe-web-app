import type { RankKey } from '@/lib/ranks'
import { cn } from '@/lib/utils'

export function RankEmblem({
  tier,
  size = 24,
  className,
}: {
  tier: RankKey
  size?: number
  className?: string
}) {
  return (
    <svg
      viewBox="0 0 32 32"
      width={size}
      height={size}
      aria-hidden="true"
      data-rank={tier}
      className={cn('rank-tone shrink-0', className)}
    >
      <path
        d="M16 1.6 28.2 6.2v10.6c0 6.4-5.2 11.4-12.2 14-7-2.6-12.2-7.6-12.2-14V6.2L16 1.6Z"
        fill="var(--rank)"
        fillOpacity="0.14"
        stroke="var(--rank)"
        strokeWidth="1.6"
        strokeLinejoin="round"
      />
      <path
        d="M16 5.2 24.8 8.6v8.2c0 4.7-3.7 8.4-8.8 10.5V5.2Z"
        fill="var(--rank)"
        fillOpacity="0.24"
      />
      <path
        d="M10.2 16.4 16 10.4l5.8 6-2.3 2.3L16 15.1l-3.5 3.6-2.3-2.3Z"
        fill="var(--rank)"
      />
    </svg>
  )
}
