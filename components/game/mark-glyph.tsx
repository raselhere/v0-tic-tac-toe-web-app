import { cn } from '@/lib/utils'
import type { Mark } from '@/lib/game'

interface MarkGlyphProps {
  mark: Mark
  className?: string
  animate?: boolean
}

export function MarkGlyph({ mark, className, animate = false }: MarkGlyphProps) {
  const stroke = mark === 'X' ? 'var(--mark-x)' : 'var(--mark-o)'
  const glow = mark === 'X' ? 'mark-glow-x' : 'mark-glow-o'

  return (
    <svg
      viewBox="0 0 100 100"
      fill="none"
      aria-hidden="true"
      className={cn(animate && glow, className)}
    >
      {mark === 'X' ? (
        <>
          <path
            d="M24 24 76 76"
            pathLength={1}
            stroke={stroke}
            strokeWidth={11}
            strokeLinecap="round"
            className={animate ? 'mark-stroke' : undefined}
          />
          <path
            d="M76 24 24 76"
            pathLength={1}
            stroke={stroke}
            strokeWidth={11}
            strokeLinecap="round"
            className={animate ? 'mark-stroke mark-stroke-2' : undefined}
          />
        </>
      ) : (
        <circle
          cx={50}
          cy={50}
          r={27}
          pathLength={1}
          stroke={stroke}
          strokeWidth={11}
          transform="rotate(-90 50 50)"
          className={animate ? 'mark-stroke mark-circle' : undefined}
        />
      )}
    </svg>
  )
}
