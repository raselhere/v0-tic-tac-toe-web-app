import type { Cell, Mark } from '@/lib/game'

export const WIN_LINES: readonly (readonly [number, number, number])[] = [
  [0, 1, 2],
  [3, 4, 5],
  [6, 7, 8],
  [0, 3, 6],
  [1, 4, 7],
  [2, 5, 8],
  [0, 4, 8],
  [2, 4, 6],
]

export interface BoardResult {
  status: 'playing' | 'won' | 'draw'
  winner: Mark | null
  line: number[] | null
}

export function emptyBoard(): Cell[] {
  return Array<Cell>(9).fill(null)
}

export function otherMark(mark: Mark): Mark {
  return mark === 'X' ? 'O' : 'X'
}

export function evaluateBoard(board: readonly Cell[]): BoardResult {
  for (const [a, b, c] of WIN_LINES) {
    const mark = board[a]
    if (mark && mark === board[b] && mark === board[c]) {
      return { status: 'won', winner: mark, line: [a, b, c] }
    }
  }
  if (board.every((cell) => cell !== null)) {
    return { status: 'draw', winner: null, line: null }
  }
  return { status: 'playing', winner: null, line: null }
}
