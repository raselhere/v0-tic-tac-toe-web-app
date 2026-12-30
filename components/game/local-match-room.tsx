'use client'

import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useRouter } from 'next/navigation'
import { ArrowLeft, Bot, Smartphone } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Confetti } from '@/components/confetti'
import { Board } from '@/components/game/board'
import { LocalResultOverlay } from '@/components/game/local-result-overlay'
import { PlayerCard } from '@/components/game/player-card'
import { SoundToggle } from '@/components/game/sound-toggle'
import { WaitingDots } from '@/components/game/waiting-dots'
import { useAccount } from '@/hooks/use-account'
import { AI_LEVELS, chooseAiMove, type AiDifficulty } from '@/lib/ai'
import { cleanName, NAME_MAX_LENGTH, type Cell, type Mark, type MatchStatus } from '@/lib/game'
import { loadIdentity } from '@/lib/player'
import { playClick, playDraw, playInvalid, playLose, playPlace, playWin } from '@/lib/sound'
import { emptyBoard, evaluateBoard, otherMark } from '@/lib/tictactoe'
import { cn } from '@/lib/utils'

interface LocalGame {
  board: Cell[]
  turn: Mark
  status: MatchStatus
  winner: Mark | null
  winningLine: number[] | null
  round: number
  scoreX: number
  scoreO: number
}

function createRound(round: number, scoreX: number, scoreO: number): LocalGame {
  return {
    board: emptyBoard(),
    turn: round % 2 === 0 ? 'O' : 'X',
    status: 'playing',
    winner: null,
    winningLine: null,
    round,
    scoreX,
    scoreO,
  }
}

const AI_MOVE_MIN_DELAY = 480
const AI_MOVE_JITTER = 340

export function LocalMatchRoom({
  mode,
  level,
}: {
  mode: 'ai' | 'offline'
  level: AiDifficulty
}) {
  const router = useRouter()
  const { profile } = useAccount()

  const [game, setGame] = useState<LocalGame>(() => createRound(1, 0, 0))
  const [showConfetti, setShowConfetti] = useState(false)
  const [xName, setXName] = useState('')
  const [oName, setOName] = useState('')
  const [guestName, setGuestName] = useState('')

  const aiLevel = useMemo(
    () => AI_LEVELS.find((item) => item.key === level) ?? AI_LEVELS[1],
    [level],
  )

  useEffect(() => {
    setGuestName(cleanName(loadIdentity().name))
  }, [])

  const displayXName =
    mode === 'ai' ? (profile?.username ?? (guestName || 'You')) : cleanName(xName) || 'Player 1'
  const displayOName = mode === 'ai' ? aiLevel.name : cleanName(oName) || 'Player 2'

  const applyMove = useCallback((index: number) => {
    setGame((current) => {
      if (current.status !== 'playing' || current.board[index] !== null) return current
      const mark = current.turn
      const nextBoard = [...current.board]
      nextBoard[index] = mark
      const result = evaluateBoard(nextBoard)
      return {
        ...current,
        board: nextBoard,
        turn: result.status === 'playing' ? otherMark(mark) : current.turn,
        status: result.status,
        winner: result.winner,
        winningLine: result.line,
        scoreX: current.scoreX + (result.winner === 'X' ? 1 : 0),
        scoreO: current.scoreO + (result.winner === 'O' ? 1 : 0),
      }
    })
  }, [])

  // AI turn: wait a beat so the move reads as a deliberate reply.
  useEffect(() => {
    if (mode !== 'ai' || game.status !== 'playing' || game.turn !== 'O') return

    const timer = window.setTimeout(
      () => {
        const move = chooseAiMove(game.board, 'O', level)
        if (move !== null) applyMove(move)
      },
      AI_MOVE_MIN_DELAY + Math.random() * AI_MOVE_JITTER,
    )

    return () => window.clearTimeout(timer)
  }, [applyMove, game.board, game.status, game.turn, level, mode])

  const previousRef = useRef<LocalGame | null>(null)
  useEffect(() => {
    const previous = previousRef.current
    previousRef.current = game
    if (!previous) return

    let placed: Mark | null = null
    for (let index = 0; index < 9; index += 1) {
      if (game.board[index] && !previous.board[index]) placed = game.board[index]
    }
    if (placed) playPlace(placed)

    if (previous.status === 'playing' && game.status === 'won') {
      if (mode === 'ai' && game.winner === 'O') {
        playLose()
      } else {
        playWin()
        setShowConfetti(true)
      }
      return
    }
    if (previous.status === 'playing' && game.status === 'draw') {
      playDraw()
    }
  }, [game, mode])

  const interactive = game.status === 'playing' && (mode === 'offline' || game.turn === 'X')

  const handleCellClick = useCallback(
    (index: number) => {
      if (game.status !== 'playing') return
      if (game.board[index] !== null) return
      if (mode === 'ai' && game.turn !== 'X') {
        playInvalid()
        return
      }
      applyMove(index)
    },
    [applyMove, game.board, game.status, game.turn, mode],
  )

  const handleNextRound = useCallback(() => {
    playClick()
    setShowConfetti(false)
    setGame((current) => createRound(current.round + 1, current.scoreX, current.scoreO))
  }, [])

  const handleLeave = useCallback(() => {
    playClick()
    router.push('/')
  }, [router])

  const isAiThinking = mode === 'ai' && game.status === 'playing' && game.turn === 'O'
  const activeMark: Mark | null =
    game.status === 'won' ? game.winner : game.status === 'playing' ? game.turn : null

  const statusText = (() => {
    if (game.status === 'won') {
      if (mode === 'ai') {
        return game.winner === 'X' ? 'You win this round' : `${displayOName} wins this round`
      }
      return `${game.winner === 'X' ? displayXName : displayOName} wins this round`
    }
    if (game.status === 'draw') return 'Draw — nobody lined up three'
    if (mode === 'ai') return game.turn === 'X' ? 'Your move' : `${displayOName} is thinking`
    return `${game.turn === 'X' ? displayXName : displayOName} to move`
  })()

  const statusTone =
    activeMark === 'X'
      ? 'border-mark-x/40 bg-mark-x/10 text-mark-x'
      : activeMark === 'O'
        ? 'border-mark-o/40 bg-mark-o/10 text-mark-o'
        : 'border-border bg-card/80 text-muted-foreground'

  const showResult = game.status === 'won' || game.status === 'draw'
  const previewMark: Mark = mode === 'ai' ? 'X' : game.turn

  return (
    <main className="relative min-h-svh overflow-x-hidden bg-background text-foreground">
      <div aria-hidden="true" className="bg-dot-grid pointer-events-none absolute inset-0 opacity-60" />
      <Confetti isActive={showConfetti} />

      <header className="relative mx-auto flex w-full max-w-6xl items-center justify-between gap-3 px-5 py-5 md:px-8">
        <button
          type="button"
          onClick={handleLeave}
          className="inline-flex h-10 items-center gap-2 rounded-xl px-2 text-sm font-medium text-muted-foreground transition-colors hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
        >
          <ArrowLeft className="size-4" />
          <span className="hidden sm:inline">Lobby</span>
        </button>

        <div className="flex items-center gap-2.5">
          <span className="inline-flex h-10 items-center gap-2 rounded-xl border border-border bg-card/70 px-3.5 text-sm font-medium text-foreground">
            {mode === 'ai' ? (
              <Bot className="size-4 text-muted-foreground" />
            ) : (
              <Smartphone className="size-4 text-muted-foreground" />
            )}
            {mode === 'ai' ? `Versus AI · ${aiLevel.name}` : 'Pass & play'}
          </span>
          <SoundToggle />
        </div>
      </header>

      <div className="relative mx-auto grid w-full max-w-6xl gap-6 px-5 pt-1 pb-16 md:px-8 lg:grid-cols-[minmax(0,1fr)_360px] lg:items-start lg:gap-12 lg:pt-6">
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
                {game.status === 'playing' && (
                  <span className="relative flex size-2">
                    <span
                      className={cn(
                        'absolute inline-flex size-full animate-ping rounded-full opacity-70',
                        game.turn === 'X' ? 'bg-mark-x' : 'bg-mark-o',
                      )}
                    />
                    <span
                      className={cn(
                        'relative inline-flex size-2 rounded-full',
                        game.turn === 'X' ? 'bg-mark-x' : 'bg-mark-o',
                      )}
                    />
                  </span>
                )}
                <span>{statusText}</span>
                {isAiThinking && <WaitingDots className="ml-0.5" />}
              </div>
            </div>

            <div className="relative mx-auto w-full">
              <Board
                key={game.round}
                board={game.board}
                winningLine={game.winningLine}
                winner={game.winner}
                myMark={previewMark}
                interactive={interactive}
                pendingCell={null}
                onCellClick={handleCellClick}
              />

              {showResult && (
                <LocalResultOverlay
                  round={game.round}
                  status={game.status}
                  winner={game.winner}
                  scoreX={game.scoreX}
                  scoreO={game.scoreO}
                  xName={displayXName}
                  oName={displayOName}
                  versusAi={mode === 'ai'}
                  onNextRound={handleNextRound}
                />
              )}
            </div>

            <p className="mt-5 min-h-5 text-center text-xs leading-relaxed text-muted-foreground">
              {game.status === 'playing'
                ? mode === 'ai'
                  ? game.turn === 'X'
                    ? 'Pick any open square. The AI answers in under a second.'
                    : 'The AI is choosing its square.'
                  : 'Take turns on this device — hand it over after each move.'
                : 'Three in a row takes the round. Rounds alternate who opens.'}
            </p>
          </div>
        </section>

        <aside className="order-1 flex flex-col gap-3 lg:order-2">
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-1">
            <PlayerCard
              mark="X"
              name={displayXName}
              score={game.scoreX}
              isTurn={game.status === 'playing' && game.turn === 'X'}
              isYou={mode === 'ai'}
              subtitle={mode === 'ai' ? 'You' : 'This device'}
            />
            <PlayerCard
              mark="O"
              name={displayOName}
              score={game.scoreO}
              isTurn={game.status === 'playing' && game.turn === 'O'}
              isYou={false}
              subtitle={mode === 'ai' ? 'AI opponent' : 'This device'}
            />
          </div>

          <div className="rounded-2xl border border-border bg-card/70 p-4">
            <div className="flex items-center justify-between">
              <span className="font-mono text-[11px] font-medium tracking-[0.2em] text-muted-foreground uppercase">
                Round {game.round}
              </span>
              <span className="text-xs text-muted-foreground">
                {game.round % 2 === 1 ? 'X opens' : 'O opens'}
              </span>
            </div>
            <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
              {mode === 'ai'
                ? `${aiLevel.blurb} Practice matches never touch your rank points.`
                : 'Scores count for this visit only. Leave the page and the tally resets.'}
            </p>
          </div>

          {mode === 'offline' && (
            <div className="rounded-2xl border border-border bg-card/70 p-4">
              <p className="font-mono text-[11px] font-medium tracking-[0.2em] text-muted-foreground uppercase">
                Players on this device
              </p>
              <div className="mt-3 grid grid-cols-2 gap-2.5">
                <div>
                  <Label htmlFor="local-x-name" className="text-xs font-semibold text-mark-x">
                    X
                  </Label>
                  <Input
                    id="local-x-name"
                    value={xName}
                    onChange={(event) => setXName(event.target.value)}
                    maxLength={NAME_MAX_LENGTH}
                    placeholder="Player 1"
                    className="mt-1.5 h-10 rounded-xl border-border bg-background/60 px-3 text-sm"
                  />
                </div>
                <div>
                  <Label htmlFor="local-o-name" className="text-xs font-semibold text-mark-o">
                    O
                  </Label>
                  <Input
                    id="local-o-name"
                    value={oName}
                    onChange={(event) => setOName(event.target.value)}
                    maxLength={NAME_MAX_LENGTH}
                    placeholder="Player 2"
                    className="mt-1.5 h-10 rounded-xl border-border bg-background/60 px-3 text-sm"
                  />
                </div>
              </div>
            </div>
          )}

          <Button
            type="button"
            variant="outline"
            onClick={handleLeave}
            className="h-11 rounded-xl border-border bg-card/60 hover:bg-secondary/60"
          >
            <ArrowLeft /> Back to lobby
          </Button>
        </aside>
      </div>
    </main>
  )
}
