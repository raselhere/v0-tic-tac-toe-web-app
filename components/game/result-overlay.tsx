'use client'

import Link from 'next/link'
import { ArrowLeft, Loader2, RotateCcw } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { MarkGlyph } from '@/components/game/mark-glyph'
import { WaitingDots } from '@/components/game/waiting-dots'
import { RANK_POINTS } from '@/lib/ranks'
import { cn } from '@/lib/utils'
import type { Mark, MatchRow } from '@/lib/game'

interface ResultOverlayProps {
  match: MatchRow
  myMark: Mark | null
  myVoted: boolean
  opponentVoted: boolean
  opponentName: string | null
  rematchBusy: boolean
  onRematch: () => void
}

export function ResultOverlay({
  match,
  myMark,
  myVoted,
  opponentVoted,
  opponentName,
  rematchBusy,
  onRematch,
}: ResultOverlayProps) {
  const isDraw = match.status === 'draw'
  const winner = match.winner
  const winnerName =
    winner === 'X' ? (match.x_name ?? 'Player') : winner === 'O' ? (match.o_name ?? 'Player') : null
  const iWon = winner !== null && winner === myMark
  const rivalLabel = opponentName ?? 'your opponent'

  const headline = isDraw
    ? 'Dead heat.'
    : iWon
      ? `You take round ${match.round}.`
      : `${winnerName} takes round ${match.round}.`

  const subline = isDraw
    ? 'Nobody lined up three this time.'
    : iWon
      ? 'Three in a row — clean.'
      : `${winnerName} lined up three.`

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
          {isDraw ? `Round ${match.round} · Draw` : `Round ${match.round} · Winner`}
        </p>
        <h2 className="mt-1.5 font-display text-2xl leading-tight font-bold tracking-tight text-balance">
          {headline}
        </h2>
        <p className="mt-1 text-sm text-muted-foreground">{subline}</p>

        {match.ranked && myMark && (
          <p className="mt-2.5 inline-flex items-center rounded-full border border-primary/30 bg-primary/10 px-3 py-1 font-mono text-[11px] tracking-wider text-primary">
            {isDraw
              ? `Draw · +${RANK_POINTS.draw} rank points`
              : iWon
                ? `Win · +${RANK_POINTS.win} rank points`
                : `Loss · −${Math.abs(RANK_POINTS.loss)} rank points`}
          </p>
        )}

        <div className="mt-4 flex items-center justify-center gap-3 rounded-2xl border border-border bg-background/50 px-4 py-2.5 font-display text-sm font-semibold">
          <span className="max-w-[92px] truncate text-mark-x">{match.x_name ?? 'Player'}</span>
          <span className="font-mono text-base tracking-wider text-foreground tabular-nums">
            {match.score_x} – {match.score_o}
          </span>
          <span className="max-w-[92px] truncate text-mark-o">{match.o_name ?? 'Player'}</span>
        </div>

        {myMark ? (
          <>
            <Button
              type="button"
              onClick={onRematch}
              disabled={myVoted || rematchBusy}
              className={cn(
                'mt-4 h-12 w-full rounded-xl text-base font-semibold',
                'bg-primary text-primary-foreground hover:bg-primary/90',
              )}
            >
              {myVoted || rematchBusy ? (
                <Loader2 className="animate-spin" />
              ) : (
                <RotateCcw />
              )}
              {myVoted ? 'Rematch requested' : 'Rematch'}
            </Button>

            <div className="mt-2.5 min-h-5 text-xs text-muted-foreground">
              {myVoted ? (
                <span className="inline-flex items-center gap-1.5">
                  Waiting for {rivalLabel} to accept <WaitingDots />
                </span>
              ) : opponentVoted ? (
                <span className="text-foreground/80">
                  {rivalLabel} is ready for another round.
                </span>
              ) : (
                <span>Both players have to agree before a new round starts.</span>
              )}
            </div>

            <p className="mt-2 text-[11px] text-muted-foreground">
              {match.round % 2 === 1 ? 'O opens the next round.' : 'X opens the next round.'}
            </p>
          </>
        ) : (
          <>
            <p className="mt-4 text-xs text-muted-foreground">
              You&apos;re watching — the players are choosing whether to run it back.
            </p>
            <Button
              asChild
              variant="outline"
              className="mt-4 h-11 w-full rounded-xl border-border bg-background/60 hover:bg-secondary/60"
            >
              <Link href="/">
                <ArrowLeft /> Back to lobby
              </Link>
            </Button>
          </>
        )}
      </div>
    </div>
  )
}
