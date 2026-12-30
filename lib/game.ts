export type Mark = 'X' | 'O'
export type Cell = Mark | null
export type MatchStatus = 'waiting' | 'playing' | 'won' | 'draw'

export interface MatchRow {
  id: string
  code: string
  board: Cell[]
  turn: Mark
  status: MatchStatus
  winner: Mark | null
  winning_line: number[] | null
  round: number
  score_x: number
  score_o: number
  x_name: string | null
  o_name: string | null
  rematch_x: boolean
  rematch_o: boolean
  ranked: boolean
  created_at: string
  updated_at: string
}

export interface OpenMatch {
  id: string
  code: string
  x_name: string | null
  created_at: string
}

export const MATCH_COLUMNS =
  'id, code, board, turn, status, winner, winning_line, round, score_x, score_o, x_name, o_name, rematch_x, rematch_o, ranked, created_at, updated_at'

export const NAME_MAX_LENGTH = 20
export const ROOM_CODE_LENGTH = 6

export function normalizeRoomCode(value: string): string {
  return value
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, '')
    .slice(0, ROOM_CODE_LENGTH)
}

export function cleanName(value: string): string {
  return value.trim().slice(0, NAME_MAX_LENGTH)
}

/** PostgREST returns a composite row either as an object or a single-item array. */
export function firstRow<T>(data: unknown): T {
  return (Array.isArray(data) ? data[0] : data) as T
}

const ERROR_MESSAGES: Record<string, string> = {
  match_not_found: "We couldn't find that table. Check the code and try again.",
  match_unavailable: 'That table already has two players.',
  match_not_playing: 'This round is already over — start a rematch.',
  not_your_turn: "Hold on, it's not your turn yet.",
  cell_taken: 'That square was just taken.',
  not_a_player: "You're not seated at that table.",
  invalid_cell: "That move isn't valid.",
  invalid_player_token: 'Your player session expired. Refresh the page and try again.',
}

export function describeGameError(message: string): string {
  const key = Object.keys(ERROR_MESSAGES).find((candidate) => message.includes(candidate))
  return key ? ERROR_MESSAGES[key] : 'Something went wrong. Please try again.'
}

export function formatTableAge(createdAt: string): string {
  const seconds = Math.max(0, Math.floor((Date.now() - new Date(createdAt).getTime()) / 1000))
  if (seconds < 45) return 'just now'
  const minutes = Math.floor(seconds / 60)
  if (minutes < 1) return 'just now'
  if (minutes < 60) return `${minutes}m ago`
  const hours = Math.floor(minutes / 60)
  return `${hours}h ago`
}
