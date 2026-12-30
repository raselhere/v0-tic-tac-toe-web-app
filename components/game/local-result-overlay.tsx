'use client'

import { RotateCcw } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { MarkGlyph } from '@/components/game/mark-glyph'
import type { Mark, MatchStatus } from '@/lib/game'

interface LocalResultOverlayProps {
  round: number
  status: MatchStatus
  winner: Mark | null
  scoreX: number
  scoreO: number
  xName: string
  oName: string
  versusAi: boolean
  onNextRound: () => void
}

export function LocalResultOverlay({
  round,
  status,
  winner,
  scoreX,
  scoreO,
  xName,
  oName,
  versusAi,
  onNextRound,
}: LocalResultOverlayProps) {
  const isDraw = status === 'draw'
  const winnerName = winner === 'X' ? xName : winner === 'O' ? oName : null
  const humanWon = versusAi && winner === 'X'

  const headline = isDraw
    ? 'Dead heat.'
    : humanWon
      ? `You take round ${round}.`
      : `${winnerName ?? 'Nobody'} takes round ${round}.`

  const subline = isDraw
    ? 'Nobody lined up three this time.'
    : humanWon
      ? 'Three in a row — clean.'
      : versusAi
        ? `${winnerName ?? 'The AI'} lined up three. Run it back?`
        : `${winnerName ?? 'The winner'} lined up three.`

  return (
    <div
      role="status"
      aria-live="polite"
      className="absolute inset-0 z-20 flex items-center justify-center rounded-[1.75rem] border border-border/80 bg-background/80 p-4 backdrop-blur-md duration-300 animate-in fade-in-0 sm:p-6"
    >
      <div className="w-full max-w-[300px] rounded-3xl border border-border bg-card p-5 text-center shadow-2xl shadow-black/50 duration-300 animate-in zoom-in-95 slide-in-from-bottom-2">
        <div className="mx-auto flex h-14 items-center justify-center gap-1">
          {isDraw ? (
            <>
              <MarkGlyph mark="X" animate className="h-12 w-12" />
              <MarkGlyph mark="O" animate className="h-12 w-12" />
            </>
          ) : winner ? (
            <MarkGlyph mark={winner} animate className="h-14 w-14" />
          ) : null}
        </div>

        <p className="mt-3 font-mono text-[10px] tracking-[0.28em] text-muted-foreground uppercase">
          {isDraw ? `Round ${round} · Draw` : `Round ${round} · Winner`}
        </p>
        <h2 className="mt-1.5 font-display text-2xl leading-tight font-bold tracking-tight text-balance">
          {headline}
        </h2>
        <p className="mt-1 text-sm text-muted-foreground">{subline}</p>

        <div className="mt-4 flex items-center justify-center gap-3 rounded-2xl border border-border bg-background/50 px-4 py-2.5 font-display text-sm font-semibold">
          <span className="max-w-[92px] truncate text-mark-x">{xName}</span>
          <span className="font-mono text-base tracking-wider text-foreground tabular-nums">
            {scoreX} – {scoreO}
          </span>
          <span className="max-w-[92px] truncate text-mark-o">{oName}</span>
        </div>

        <Button
          type="button"
          onClick={onNextRound}
          className="mt-4 h-12 w-full rounded-xl text-base font-semibold"
        >
          <RotateCcw /> Play round {round + 1}
        </Button>
        <p className="mt-2.5 text-[11px] text-muted-foreground">
          {round % 2 === 1 ? 'O opens the next round.' : 'X opens the next round.'}
        </p>
      </div>
    </div>
  )
}
