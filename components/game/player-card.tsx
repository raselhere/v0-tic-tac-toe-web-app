import { cn } from '@/lib/utils'
import type { Mark } from '@/lib/game'
import { MarkGlyph } from '@/components/game/mark-glyph'

interface PlayerCardProps {
  mark: Mark
  name: string | null
  score: number
  isTurn: boolean
  isYou: boolean
  waitingLabel?: string
  subtitle?: string
}

export function PlayerCard({
  mark,
  name,
  score,
  isTurn,
  isYou,
  waitingLabel = 'Open seat',
  subtitle,
}: PlayerCardProps) {
  const accent = mark === 'X' ? 'var(--mark-x)' : 'var(--mark-o)'

  return (
    <div
      className={cn(
        'relative flex items-center gap-3 rounded-2xl border bg-card/70 px-4 py-3 transition-all duration-300',
        isTurn
          ? mark === 'X'
            ? 'turn-pulse-x border-mark-x/60'
            : 'turn-pulse-o border-mark-o/60'
          : 'border-border',
        !name && 'border-dashed opacity-70',
      )}
    >
      <div
        className={cn(
          'flex size-10 shrink-0 items-center justify-center rounded-xl border',
          mark === 'X' ? 'border-mark-x/30 bg-mark-x/10' : 'border-mark-o/30 bg-mark-o/10',
        )}
      >
        <MarkGlyph mark={mark} className="size-5" />
      </div>

      <div className="min-w-0 flex-1">
        <p className="truncate font-display text-base leading-tight font-semibold">
          {name ?? waitingLabel}
        </p>
        <p className="truncate text-xs text-muted-foreground">
          {subtitle ?? (isYou ? 'You' : name ? 'Opponent' : 'Waiting to join')}
        </p>
      </div>

      <div className="text-right">
        <p
          className="font-display text-2xl leading-none font-bold tabular-nums"
          style={{ color: accent }}
        >
          {score}
        </p>
        <p className="mt-1 text-[10px] tracking-[0.18em] text-muted-foreground uppercase">wins</p>
      </div>
    </div>
  )
}
