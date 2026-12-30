import type { Cell, Mark } from '@/lib/game'
import { otherMark, WIN_LINES } from '@/lib/tictactoe'

export type AiDifficulty = 'easy' | 'medium' | 'hard'

export interface AiLevel {
  key: AiDifficulty
  name: string
  blurb: string
}

export const AI_LEVELS: readonly AiLevel[] = [
  { key: 'easy', name: 'Rookie', blurb: 'Plays on instinct and misses open threes.' },
  { key: 'medium', name: 'Contender', blurb: 'Sharp most turns, slips now and then.' },
  { key: 'hard', name: 'Flawless', blurb: 'Perfect play. A draw is the best result.' },
]

export function parseAiDifficulty(value: unknown): AiDifficulty {
  return value === 'easy' || value === 'medium' || value === 'hard' ? value : 'medium'
}

function winnerOf(board: readonly Cell[]): Mark | 'draw' | null {
  for (const [a, b, c] of WIN_LINES) {
    const mark = board[a]
    if (mark && mark === board[b] && mark === board[c]) return mark
  }
  return board.every((cell) => cell !== null) ? 'draw' : null
}

function minimax(
  board: Cell[],
  turn: Mark,
  ai: Mark,
  depth: number,
  memo: Map<string, number>,
): number {
  const outcome = winnerOf(board)
  if (outcome === ai) return 10 - depth
  if (outcome === 'draw') return 0
  if (outcome !== null) return depth - 10

  const key = `${board.map((cell) => cell ?? '-').join('')}:${turn}:${depth}`
  const cached = memo.get(key)
  if (cached !== undefined) return cached

  const maximizing = turn === ai
  let best = maximizing ? -Infinity : Infinity

  for (let index = 0; index < 9; index += 1) {
    if (board[index] !== null) continue
    board[index] = turn
    const score = minimax(board, otherMark(turn), ai, depth + 1, memo)
    board[index] = null
    best = maximizing ? Math.max(best, score) : Math.min(best, score)
  }

  memo.set(key, best)
  return best
}

function pickRandom(moves: number[]): number {
  return moves[Math.floor(Math.random() * moves.length)]
}

export function chooseAiMove(
  board: readonly Cell[],
  ai: Mark,
  difficulty: AiDifficulty,
): number | null {
  const open: number[] = []
  board.forEach((cell, index) => {
    if (cell === null) open.push(index)
  })
  if (open.length === 0) return null

  if (difficulty === 'easy') return pickRandom(open)
  if (difficulty === 'medium' && Math.random() < 0.45) return pickRandom(open)

  const working = [...board]
  const memo = new Map<string, number>()
  let bestScore = -Infinity
  let bestMoves: number[] = []

  for (const index of open) {
    working[index] = ai
    const score = minimax(working, otherMark(ai), ai, 1, memo)
    working[index] = null
    if (score > bestScore) {
      bestScore = score
      bestMoves = [index]
    } else if (score === bestScore) {
      bestMoves.push(index)
    }
  }

  return pickRandom(bestMoves)
}
