'use client'

import { useCallback, useEffect, useMemo, useRef, useState, type FormEvent } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import useSWR from 'swr'
import { ArrowLeft, Check, Copy, Loader2, LogOut, SearchX } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Confetti } from '@/components/confetti'
import { Board } from '@/components/game/board'
import { PlayerCard } from '@/components/game/player-card'
import { ResultOverlay } from '@/components/game/result-overlay'
import { JoinOverlay, SeatLoadingOverlay, WaitingOverlay } from '@/components/game/room-overlays'
import { SoundToggle } from '@/components/game/sound-toggle'
import { WaitingDots } from '@/components/game/waiting-dots'
import { useAccount } from '@/hooks/use-account'
import { RANK_POINTS } from '@/lib/ranks'
import { createClient } from '@/lib/supabase/client'
import {
  cleanName,
  describeGameError,
  firstRow,
  MATCH_COLUMNS,
  type Cell,
  type Mark,
  type MatchRow,
} from '@/lib/game'
import { loadIdentity, saveIdentity, type PlayerIdentity } from '@/lib/player'
import {
  playClick,
  playDraw,
  playInvalid,
  playLose,
  playNotify,
  playOpponentJoined,
  playPlace,
  playPop,
  playWin,
  playYourTurn,
} from '@/lib/sound'
import { cn } from '@/lib/utils'

async function fetchMatch(code: string): Promise<MatchRow | null> {
  const supabase = createClient()
  const { data, error } = await supabase
    .from('matches')
    .select(MATCH_COLUMNS)
    .eq('code', code)
    .maybeSingle()

  if (error) throw error
  return (data as MatchRow | null) ?? null
}

const EMPTY_BOARD: Cell[] = [null, null, null, null, null, null, null, null, null]

export function MatchRoom({ code }: { code: string }) {
  const router = useRouter()
  const supabase = useMemo(() => createClient(), [])
  const { profile, refresh: refreshAccount } = useAccount()

  const {
    data: match,
    error: matchError,
    isLoading,
    mutate,
  } = useSWR<MatchRow | null>(['match', code], () => fetchMatch(code), {
    revalidateOnFocus: true,
    shouldRetryOnError: false,
  })

  const [identity, setIdentity] = useState<PlayerIdentity | null>(null)
  const [name, setName] = useState('')
  const [seat, setSeat] = useState<Mark | null>(null)
  const [seatResolved, setSeatResolved] = useState(false)
  const [busy, setBusy] = useState<'join' | 'rematch' | 'cancel' | null>(null)
  const [actionError, setActionError] = useState<string | null>(null)
  const [pendingCell, setPendingCell] = useState<number | null>(null)
  const [optimisticMove, setOptimisticMove] = useState<{ index: number; mark: Mark } | null>(null)
  const [copied, setCopied] = useState<'code' | 'link' | null>(null)
  const [showConfetti, setShowConfetti] = useState(false)

  useEffect(() => {
    const loaded = loadIdentity()
    setIdentity(loaded)
    setName(loaded.name)
  }, [])

  useEffect(() => {
    if (!identity) return
    let active = true
    supabase
      .rpc('get_seat', { p_code: code, p_token: identity.token })
      .then(({ data, error }) => {
        if (!active) return
        if (!error) setSeat((data as Mark | null) ?? null)
        setSeatResolved(true)
      })
    return () => {
      active = false
    }
  }, [code, identity, match?.id, supabase])

  useEffect(() => {
    const channel = supabase
      .channel(`match-${code}`)
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'matches', filter: `code=eq.${code}` },
        () => {
          void mutate()
        },
      )
      .subscribe()

    return () => {
      void supabase.removeChannel(channel)
    }
  }, [code, mutate, supabase])

  /* eslint-disable react-hooks/exhaustive-deps */
  const previousMatchRef = useRef<MatchRow | null>(null)
  useEffect(() => {
    const previous = previousMatchRef.current
    previousMatchRef.current = match ?? null
    if (!match || !previous || !seat) return

    if (previous.status === 'waiting' && match.status === 'playing' && seat === 'X') {
      playOpponentJoined()
    }

    let lastPlaced: Mark | null = null
    for (let i = 0; i < 9; i += 1) {
      if (match.board[i] && !previous.board[i]) {
        lastPlaced = match.board[i]
      }
    }
    if (lastPlaced) playPlace(lastPlaced)

    const opponentVotedNow =
      seat === 'X'
        ? !previous.rematch_o && match.rematch_o
        : !previous.rematch_x && match.rematch_x
    if (opponentVotedNow) playNotify()

    if (previous.status === 'playing' && match.status === 'won') {
      if (match.ranked) void refreshAccount()
      if (match.winner === seat) {
        playWin()
        setShowConfetti(true)
      } else {
        playLose()
      }
      return
    }
    if (previous.status === 'playing' && match.status === 'draw') {
      if (match.ranked) void refreshAccount()
      playDraw()
      return
    }

    const newRoundStarted =
      (previous.status === 'won' || previous.status === 'draw') && match.status === 'playing'
    if (newRoundStarted) {
      setShowConfetti(false)
      setActionError(null)
      if (match.turn === seat) playYourTurn()
      return
    }

    const turnArrived =
      previous.status === 'playing' &&
      match.status === 'playing' &&
      previous.turn !== match.turn &&
      match.turn === seat &&
      lastPlaced !== null
    if (turnArrived) playYourTurn()
  }, [match, seat])
  /* eslint-enable react-hooks/exhaustive-deps */

  const myMark = seat
  const xName = match?.x_name ?? null
  const oName = match?.o_name ?? null
  const opponentName = myMark === 'X' ? oName : myMark === 'O' ? xName : null
  const myVoted = match
    ? myMark === 'X'
      ? match.rematch_x
      : myMark === 'O'
        ? match.rematch_o
        : false
    : false
  const opponentVoted = match
    ? myMark === 'X'
      ? match.rematch_o
      : myMark === 'O'
        ? match.rematch_x
        : false
    : false
  const isMyTurn = !!match && !!myMark && match.status === 'playing' && match.turn === myMark

  const displayBoard = useMemo<Cell[]>(() => {
    if (!match) return EMPTY_BOARD
    if (!optimisticMove || match.board[optimisticMove.index]) return match.board
    const next = [...match.board]
    next[optimisticMove.index] = optimisticMove.mark
    return next
  }, [match, optimisticMove])

  const handleCellClick = useCallback(
    async (index: number) => {
      if (!match || !identity || !myMark) return
      if (match.status !== 'playing' || match.turn !== myMark) {
        playInvalid()
        return
      }
      if (match.board[index] || pendingCell !== null) return

      setActionError(null)
      setPendingCell(index)
      setOptimisticMove({ index, mark: myMark })

      const { data, error } = await supabase.rpc('make_move', {
        p_match_id: match.id,
        p_token: identity.token,
        p_cell: index,
      })

      setPendingCell(null)
      setOptimisticMove(null)

      if (error) {
        playInvalid()
        setActionError(describeGameError(error.message))
        void mutate()
        return
      }

      void mutate(firstRow<MatchRow>(data), { revalidate: false })
    },
    [identity, match, mutate, myMark, pendingCell, supabase],
  )

  const handleJoinNameChange = useCallback(
    (value: string) => {
      setName(value)
      if (identity) {
        const nextIdentity = { ...identity, name: cleanName(value) }
        saveIdentity(nextIdentity)
        setIdentity(nextIdentity)
      }
    },
    [identity],
  )

  const handleJoin = useCallback(
    async (event: FormEvent<HTMLFormElement>) => {
      event.preventDefault()
      if (!identity || busy) return
      const cleaned = profile?.username ?? cleanName(name)
      if (!cleaned) {
        setActionError('Add your name before joining the table.')
        playInvalid()
        return
      }

      if (!profile) {
        const nextIdentity = { ...identity, name: cleaned }
        saveIdentity(nextIdentity)
        setIdentity(nextIdentity)
      }

      setBusy('join')
      setActionError(null)
      playClick()
      const { data, error } = await supabase.rpc('join_match', {
        p_code: code,
        p_name: cleaned,
        p_token: identity.token,
      })
      setBusy(null)

      if (error) {
        playInvalid()
        setActionError(describeGameError(error.message))
        void mutate()
        return
      }

      setSeat('O')
      void mutate(firstRow<MatchRow>(data), { revalidate: false })
    },
    [busy, code, identity, mutate, name, profile, supabase],
  )

  const handleRematch = useCallback(async () => {
    if (!match || !identity || busy) return
    setBusy('rematch')
    setActionError(null)
    playClick()
    const { data, error } = await supabase.rpc('request_rematch', {
      p_match_id: match.id,
      p_token: identity.token,
    })
    setBusy(null)

    if (error) {
      playInvalid()
      setActionError(describeGameError(error.message))
      void mutate()
      return
    }

    void mutate(firstRow<MatchRow>(data), { revalidate: false })
  }, [busy, identity, match, mutate, supabase])

  const handleLeave = useCallback(async () => {
    playClick()
    if (match && identity && seat === 'X' && match.status === 'waiting') {
      setBusy('cancel')
      await supabase.rpc('cancel_match', { p_match_id: match.id, p_token: identity.token })
    }
    router.push('/')
  }, [identity, match, router, seat, supabase])

  const handleCopy = useCallback(async (kind: 'code' | 'link') => {
    const value =
      kind === 'code' ? code : `${window.location.origin}/match/${code}`
    try {
      await navigator.clipboard.writeText(value)
      setCopied(kind)
      playPop()
      window.setTimeout(() => setCopied(null), 1600)
    } catch {
      setActionError('Copying was blocked by the browser — select the code and copy it manually.')
    }
  }, [code])

  if (isLoading && !match) {
    return (
      <main className="flex min-h-svh items-center justify-center bg-background text-foreground">
        <div className="flex flex-col items-center gap-3 text-muted-foreground">
          <Loader2 className="size-6 animate-spin text-mark-x" />
          <p className="text-sm">Connecting to table {code}…</p>
        </div>
      </main>
    )
  }

  if (!match) {
    return (
      <main className="relative flex min-h-svh items-center justify-center overflow-hidden bg-background px-5 text-foreground">
        <div aria-hidden="true" className="bg-dot-grid pointer-events-none absolute inset-0 opacity-60" />
        <div className="relative w-full max-w-md text-center">
          <div className="mx-auto flex size-14 items-center justify-center rounded-2xl border border-border bg-card/80 text-muted-foreground">
            <SearchX className="size-6" />
          </div>
          <h1 className="mt-5 font-display text-3xl font-bold tracking-tight">Table not found</h1>
          <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
            {matchError
              ? 'We could not reach the server to check this table. Check your connection and try again.'
              : `Code ${code} is not an open table anymore. It may have been cancelled, or the room expired.`}
          </p>
          <Button asChild className="mt-6 h-11 rounded-xl px-5 font-semibold">
            <Link href="/">
              <ArrowLeft /> Back to lobby
            </Link>
          </Button>
        </div>
      </main>
    )
  }

  const statusText = (() => {
    if (match.status === 'waiting') {
      return myMark ? 'Waiting for an opponent' : 'This table is waiting for a second player'
    }
    if (match.status === 'won') {
      const winnerName = match.winner === 'X' ? (xName ?? 'Player') : (oName ?? 'Player')
      return match.winner === myMark ? 'You win this round' : `${winnerName} wins this round`
    }
    if (match.status === 'draw') return 'Draw — nobody lined up three'
    if (!myMark) {
      return `${match.turn === 'X' ? (xName ?? 'X') : (oName ?? 'O')} to move`
    }
    return match.turn === myMark ? 'Your move' : `${opponentName ?? 'Opponent'} is thinking`
  })()

  const statusTone =
    match.status === 'won' && match.winner
      ? match.winner === 'X'
        ? 'border-mark-x/40 bg-mark-x/10 text-mark-x'
        : 'border-mark-o/40 bg-mark-o/10 text-mark-o'
      : isMyTurn
        ? myMark === 'X'
          ? 'border-mark-x/40 bg-mark-x/10 text-mark-x'
          : 'border-mark-o/40 bg-mark-o/10 text-mark-o'
        : 'border-border bg-card/80 text-muted-foreground'

  const showWaitingOverlay = match.status === 'waiting' && myMark === 'X'
  const showJoinOverlay = match.status === 'waiting' && seatResolved && myMark === null
  const showSeatLoading = match.status === 'waiting' && !seatResolved
  const showResult = match.status === 'won' || match.status === 'draw'

  return (
    <main className="relative min-h-svh overflow-x-hidden bg-background text-foreground">
      <div aria-hidden="true" className="bg-dot-grid pointer-events-none absolute inset-0 opacity-60" />
      <Confetti isActive={showConfetti} />

      <header className="relative mx-auto flex w-full max-w-6xl items-center justify-between gap-3 px-5 py-5 md:px-8">
        <button
          type="button"
          onClick={handleLeave}
          className="inline-flex h-10 items-center gap-2 rounded-xl px-2 text-sm font-medium text-muted-foreground transition-colors hover:text-foreground"
        >
          <ArrowLeft className="size-4" />
          <span className="hidden sm:inline">Lobby</span>
        </button>

        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={() => handleCopy('code')}
            aria-label={`Copy table code ${code}`}
            className="inline-flex h-10 items-center gap-2 rounded-xl border border-border bg-card/70 px-3.5 font-mono text-sm font-semibold tracking-[0.2em] text-foreground transition-colors hover:border-foreground/25"
          >
            {code}
            {copied === 'code' ? (
              <Check className="size-3.5 text-mark-x" />
            ) : (
              <Copy className="size-3.5 text-muted-foreground" />
            )}
          </button>
          <SoundToggle />
        </div>
      </header>

      <div className="relative mx-auto grid w-full max-w-6xl gap-6 px-5 pb-16 pt-1 md:px-8 lg:grid-cols-[minmax(0,1fr)_360px] lg:items-start lg:gap-12 lg:pt-6">
        <section aria-label="Game board" className="order-2 flex w-full justify-center lg:order-1">
          <div className="w-full max-w-[520px]">
            <div className="mb-4 flex min-h-11 items-center justify-center">
              <div
                key={statusText}
                aria-live="polite"
                className={cn(
                  'inline-flex items-center gap-2 rounded-full border px-4 py-2 text-sm font-medium duration-300 animate-in fade-in-0 slide-in-from-bottom-1',
                  statusTone,
                )}
              >
                {isMyTurn && (
                  <span className="relative flex size-2">
                    <span
                      className={cn(
                        'absolute inline-flex size-full animate-ping rounded-full opacity-70',
                        myMark === 'X' ? 'bg-mark-x' : 'bg-mark-o',
                      )}
                    />
                    <span
                      className={cn(
                        'relative inline-flex size-2 rounded-full',
                        myMark === 'X' ? 'bg-mark-x' : 'bg-mark-o',
                      )}
                    />
                  </span>
                )}
                <span>{statusText}</span>
                {(match.status === 'waiting' || (match.status === 'playing' && !isMyTurn)) && (
                  <WaitingDots className="ml-0.5" />
                )}
              </div>
            </div>

            <div className="relative mx-auto w-full">
              <Board
                key={match.round}
                board={displayBoard}
                winningLine={match.winning_line}
                winner={match.winner}
                myMark={myMark}
                interactive={match.status === 'playing' && myMark !== null}
                pendingCell={pendingCell}
                onCellClick={handleCellClick}
              />

              {showWaitingOverlay && (
                <WaitingOverlay
                  code={code}
                  copied={copied}
                  onCopyCode={() => handleCopy('code')}
                  onCopyLink={() => handleCopy('link')}
                />
              )}

              {showJoinOverlay && (
                <JoinOverlay
                  hostName={xName}
                  name={name}
                  onNameChange={handleJoinNameChange}
                  onSubmit={handleJoin}
                  busy={busy === 'join'}
                  error={actionError}
                  lockedName={profile?.username ?? null}
                />
              )}

              {showSeatLoading && <SeatLoadingOverlay />}

              {showResult && (
                <ResultOverlay
                  match={match}
                  myMark={myMark}
                  myVoted={myVoted}
                  opponentVoted={opponentVoted}
                  opponentName={opponentName}
                  rematchBusy={busy === 'rematch'}
                  onRematch={handleRematch}
                />
              )}
            </div>

            <p className="mt-5 min-h-5 text-center text-xs leading-relaxed text-muted-foreground">
              {myMark === null
                ? match.status === 'waiting'
                  ? 'Seat open — join as O to start the game.'
                  : 'You are watching this table live.'
                : match.status === 'playing'
                  ? isMyTurn
                    ? 'Pick any open square. Moves lock in the instant you tap.'
                    : 'Moves sync instantly for both players.'
                  : 'Three in a row takes the round. Rounds alternate who opens.'}
            </p>

            {actionError && !showJoinOverlay && (
              <p role="alert" className="mt-2 text-center text-sm text-destructive">
                {actionError}
              </p>
            )}
          </div>
        </section>

        <aside className="order-1 flex flex-col gap-3 lg:order-2">
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-1">
            <PlayerCard
              mark="X"
              name={xName}
              score={match.score_x}
              isTurn={match.status === 'playing' && match.turn === 'X'}
              isYou={myMark === 'X'}
            />
            <PlayerCard
              mark="O"
              name={oName}
              score={match.score_o}
              isTurn={match.status === 'playing' && match.turn === 'O'}
              isYou={myMark === 'O'}
            />
          </div>

          <div className="rounded-2xl border border-border bg-card/70 p-4">
            <div className="flex items-center justify-between">
              <span className="font-mono text-[11px] font-medium tracking-[0.2em] text-muted-foreground uppercase">
                Round {match.round}
              </span>
              <span className="text-xs text-muted-foreground">
                {match.round % 2 === 1 ? 'X opens' : 'O opens'}
              </span>
            </div>
            <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
              {myMark === null
                ? match.status === 'waiting'
                  ? 'This table is waiting for a second player. Take O to start the round.'
                  : "You don't have a seat at this table — watching live."
                : 'Line up three in a row to take the round. Rounds alternate who opens.'}
            </p>
            {match.ranked && (
              <p className="mt-3 inline-flex items-center rounded-full border border-primary/30 bg-primary/10 px-2.5 py-1 font-mono text-[10px] tracking-[0.14em] text-primary uppercase">
                Ranked · Win +{RANK_POINTS.win} · Draw +{RANK_POINTS.draw} · Loss −
                {Math.abs(RANK_POINTS.loss)}
              </p>
            )}
          </div>

          {myMark === 'X' && match.status === 'waiting' ? (
            <Button
              type="button"
              variant="outline"
              onClick={handleLeave}
              disabled={busy === 'cancel'}
              className="h-11 rounded-xl border-border bg-card/60 hover:bg-secondary/60"
            >
              {busy === 'cancel' ? <Loader2 className="animate-spin" /> : <LogOut />}
              Cancel table
            </Button>
          ) : myMark ? (
            <Button
              type="button"
              variant="outline"
              onClick={handleLeave}
              className="h-11 rounded-xl border-border bg-card/60 hover:bg-secondary/60"
            >
              <LogOut /> Leave table
            </Button>
          ) : (
            <Button
              asChild
              variant="outline"
              className="h-11 rounded-xl border-border bg-card/60 hover:bg-secondary/60"
            >
              <Link href="/">
                <ArrowLeft /> Back to lobby
              </Link>
            </Button>
          )}
        </aside>
      </div>
    </main>
  )
}
