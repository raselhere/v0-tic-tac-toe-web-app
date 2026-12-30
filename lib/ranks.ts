export const RANK_POINTS = { win: 25, draw: 8, loss: -10 } as const

export type RankKey =
  | 'iron'
  | 'bronze'
  | 'silver'
  | 'gold'
  | 'platinum'
  | 'diamond'
  | 'master'
  | 'legend'

export interface RankTier {
  key: RankKey
  name: string
  minPoints: number
  blurb: string
}

export const RANK_TIERS: readonly RankTier[] = [
  { key: 'iron', name: 'Iron', minPoints: 0, blurb: 'Every climb starts here.' },
  { key: 'bronze', name: 'Bronze', minPoints: 100, blurb: 'Finding your footing.' },
  { key: 'silver', name: 'Silver', minPoints: 250, blurb: 'Forking with intent.' },
  { key: 'gold', name: 'Gold', minPoints: 450, blurb: 'Consistently dangerous.' },
  { key: 'platinum', name: 'Platinum', minPoints: 700, blurb: 'Reads three moves ahead.' },
  { key: 'diamond', name: 'Diamond', minPoints: 1000, blurb: 'Rarely leaves a square open.' },
  { key: 'master', name: 'Master', minPoints: 1400, blurb: 'Turns draws into traps.' },
  { key: 'legend', name: 'Legend', minPoints: 1900, blurb: 'The top of the ladder.' },
]

export interface RankInfo {
  tier: RankTier
  index: number
  next: RankTier | null
  /** 0–1 progress through the current tier toward the next one. */
  progress: number
  pointsToNext: number | null
  floor: number
}

export function getRankInfo(points: number): RankInfo {
  const safe = Math.max(0, Math.floor(Number.isFinite(points) ? points : 0))

  let index = 0
  for (let i = 0; i < RANK_TIERS.length; i += 1) {
    if (safe >= RANK_TIERS[i].minPoints) index = i
  }

  const tier = RANK_TIERS[index]
  const next = RANK_TIERS[index + 1] ?? null

  if (!next) {
    return { tier, index, next: null, progress: 1, pointsToNext: null, floor: tier.minPoints }
  }

  const span = next.minPoints - tier.minPoints
  return {
    tier,
    index,
    next,
    progress: Math.min(1, Math.max(0, (safe - tier.minPoints) / span)),
    pointsToNext: Math.max(0, next.minPoints - safe),
    floor: tier.minPoints,
  }
}

export function roundDelta(outcome: 'win' | 'draw' | 'loss'): number {
  return RANK_POINTS[outcome]
}

export function formatDelta(delta: number): string {
  return `${delta > 0 ? '+' : delta < 0 ? '−' : ''}${Math.abs(delta)} pts`
}
