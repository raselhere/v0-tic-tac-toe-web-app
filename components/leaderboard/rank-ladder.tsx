'use client'

import { RankEmblem } from '@/components/rank/rank-emblem'
import { useAccount } from '@/hooks/use-account'
import { getRankInfo, RANK_POINTS, RANK_TIERS } from '@/lib/ranks'
import { cn } from '@/lib/utils'

const DELTAS = [
  { label: 'Win', value: RANK_POINTS.win },
  { label: 'Draw', value: RANK_POINTS.draw },
  { label: 'Loss', value: RANK_POINTS.loss },
]

export function RankLadder() {
  const { profile } = useAccount()
  const current = profile ? getRankInfo(profile.points) : null

  return (
    <section
      aria-labelledby="rank-ladder-heading"
      className="rounded-2xl border border-border bg-card/70 p-5"
    >
      <h2 id="rank-ladder-heading" className="font-display text-lg font-semibold">
        How ranked works
      </h2>
      <p className="mt-1 text-sm leading-relaxed text-muted-foreground">
        Points only move in Quick Play when both seats belong to registered accounts.
      </p>

      <dl className="mt-4 grid grid-cols-3 gap-2">
        {DELTAS.map((item) => (
          <div
            key={item.label}
            className="rounded-xl border border-border bg-background/50 px-3 py-2.5 text-center"
          >
            <dt className="text-[10px] tracking-[0.18em] text-muted-foreground uppercase">
              {item.label}
            </dt>
            <dd className="mt-0.5 font-display text-lg font-bold tabular-nums">
              {item.value > 0 ? `+${item.value}` : `−${Math.abs(item.value)}`}
            </dd>
          </div>
        ))}
      </dl>

      <ol className="mt-5 flex flex-col gap-0.5">
        {RANK_TIERS.map((tier) => {
          const isCurrent = current?.tier.key === tier.key
          return (
            <li
              key={tier.key}
              className={cn(
                'flex items-center gap-3 rounded-xl px-2.5 py-2',
                isCurrent && 'bg-secondary/70',
              )}
            >
              <RankEmblem tier={tier.key} size={24} />
              <span className="flex-1 text-sm font-medium">{tier.name}</span>
              {isCurrent && (
                <span className="rounded-full bg-primary/15 px-2 py-0.5 font-mono text-[10px] tracking-widest text-primary uppercase">
                  You
                </span>
              )}
              <span className="font-mono text-xs text-muted-foreground tabular-nums">
                {tier.minPoints}+
              </span>
            </li>
          )
        })}
      </ol>
    </section>
  )
}
