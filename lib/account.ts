export const USERNAME_MIN_LENGTH = 3
export const USERNAME_MAX_LENGTH = 16
export const PASSWORD_MIN_LENGTH = 8
export const PASSWORD_MAX_LENGTH = 72

const USERNAME_PATTERN = /^[A-Za-z0-9_]+$/
const ACCOUNT_EMAIL_DOMAIN = 'player.tictactoe-live.app'

export const PROFILE_COLUMNS =
  'id, username, points, peak_points, wins, losses, draws, games, created_at'

export interface AccountProfile {
  id: string
  username: string
  points: number
  peak_points: number
  wins: number
  losses: number
  draws: number
  games: number
  created_at: string
}

export const EMPTY_PROFILE: AccountProfile = {
  id: '',
  username: '',
  points: 0,
  peak_points: 0,
  wins: 0,
  losses: 0,
  draws: 0,
  games: 0,
  created_at: '',
}

/** Accounts are keyed by a synthetic, never-mailed address derived from the username. */
export function accountEmail(username: string): string {
  return `${username.trim().toLowerCase()}@${ACCOUNT_EMAIL_DOMAIN}`
}

export function validateUsername(value: unknown): string | null {
  if (typeof value !== 'string') return 'Choose a username.'
  const username = value.trim()
  if (username.length < USERNAME_MIN_LENGTH || username.length > USERNAME_MAX_LENGTH) {
    return `Usernames are ${USERNAME_MIN_LENGTH}–${USERNAME_MAX_LENGTH} characters long.`
  }
  if (!USERNAME_PATTERN.test(username)) {
    return 'Use only letters, numbers, and underscores.'
  }
  return null
}

export function validatePassword(value: unknown): string | null {
  if (typeof value !== 'string' || value.length < PASSWORD_MIN_LENGTH) {
    return `Passwords need at least ${PASSWORD_MIN_LENGTH} characters.`
  }
  if (value.length > PASSWORD_MAX_LENGTH) {
    return `Passwords can be at most ${PASSWORD_MAX_LENGTH} characters.`
  }
  return null
}

export function sanitizeNextPath(value: unknown): string {
  if (typeof value !== 'string') return '/'
  if (!value.startsWith('/') || value.startsWith('//') || value.includes('\\')) return '/'
  return value
}
