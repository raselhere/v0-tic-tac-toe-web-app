'use client'

import { useEffect, useMemo } from 'react'
import Link from 'next/link'
import useSWR from 'swr'
import { RotateCw, Trophy } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { useAuthDialog } from '@/components/account/auth-provider'
import { RankEmblem } from '@/components/rank/rank-emblem'
import { useAccount } from '@/hooks/use-account'
import { getRankInfo } from '@/lib/ranks'
import { createClient } from '@/lib/supabase/client'
import { cn } from '@/lib/utils'

const LEADERBOARD_COLUMNS = 'id, username, points, peak_points, wins, losses, draws, games'

interface LeaderboardRow {
  id: string
  username: string
  points: number
  peak_points: number
  wins: number
  losses: number
  draws: number
  games: number
}

async function fetchLeaderboard(): Promise<LeaderboardRow[]> {
  const supabase = createClient()
  const { data, error } = await supabase
    .from('profiles')
    .select(LEADERBOARD_COLUMNS)
    .order('points', { ascending: false })
    .order('wins', { ascending: false })
    .order('created_at', { ascending: true })
    .limit(100)

  if (error) throw error
  return (data ?? []) as LeaderboardRow[]
}

export function LeaderboardTable() {
  const supabase = useMemo(() => createClient(), [])
  const { profile } = useAccount()
  const { openAuth } = useAuthDialog()

  const {
    data: rows,
    error,
    isLoading,
    mutate,
  } = useSWR<LeaderboardRow[]>('leaderboard', fetchLeaderboard, {
    refreshInterval: 15000,
    revalidateOnFocus: true,
    dedupingInterval: 1500,
  })

  useEffect(() => {
    const channel = supabase
      .channel('leaderboard-profiles')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'profiles' },
        () => {
          void mutate()
        },
      )
      .subscribe()

    return () => {
      void supabase.removeChannel(channel)
    }
  }, [mutate, supabase])

  if (isLoading && !rows) {
    return (
      <div className="overflow-hidden rounded-2xl border border-border bg-card/60">
        <div className="h-11 border-b border-border bg-background/40" />
        {Array.from({ length: 5 }).map((_, index) => (
          <div key={index} className="flex items-center gap-4 border-b border-border/60 px-4 py-4 last:border-b-0">
            <span className="h-4 w-6 animate-pulse rounded bg-secondary" />
            <span className="h-4 w-40 animate-pulse rounded bg-secondary" />
            <span className="ml-auto h-4 w-16 animate-pulse rounded bg-secondary" />
          </div>
        ))}
      </div>
    )
  }

  if (error && !rows) {
    return (
      <div className="rounded-2xl border border-border bg-card/60 px-6 py-10 text-center">
        <p className="font-display text-lg font-semibold">Couldn&apos;t load the ladder</p>
        <p className="mt-1 text-sm leading-relaxed text-muted-foreground">
          The leaderboard is out of reach right now. Check your connection and try again.
        </p>
        <Button
          type="button"
          variant="outline"
          onClick={() => void mutate()}
          className="mt-4 h-10 rounded-xl border-border bg-background/50"
        >
          <RotateCw /> Try again
        </Button>
      </div>
    )
  }

  if (!rows || rows.length === 0) {
    return (
      <div className="rounded-2xl border border-dashed border-border bg-card/40 px-6 py-12 text-center">
        <span className="mx-auto flex size-12 items-center justify-center rounded-2xl border border-border bg-background/60 text-muted-foreground">
          <Trophy className="size-5" />
        </span>
        <p className="mt-4 font-display text-xl font-semibold">No ranked players yet</p>
        <p className="mx-auto mt-1 max-w-sm text-sm leading-relaxed text-muted-foreground">
          Create an account and finish a Quick Play round to claim the first spot on the board.
        </p>
        {profile ? (
          <Button asChild className="mt-5 h-11 rounded-xl px-5 font-semibold">
            <Link href="/">Play Quick Play</Link>
          </Button>
        ) : (
          <Button
            type="button"
            onClick={() => openAuth('signup')}
            className="mt-5 h-11 rounded-xl px-5 font-semibold"
          >
            Create account
          </Button>
        )}
      </div>
    )
  }

  return (
    <div className="overflow-hidden rounded-2xl border border-border bg-card/70">
      <div className="overflow-x-auto">
        <table className="w-full border-collapse text-left">
          <caption className="sr-only">
            Ranked tic-tac-toe players ordered by points, then wins
          </caption>
          <thead>
            <tr className="border-b border-border bg-background/40 text-[11px] tracking-[0.18em] text-muted-foreground uppercase">
              <th scope="col" className="w-12 py-3 pr-1 pl-4 font-medium">
                #
              </th>
              <th scope="col" className="py-3 pr-3 font-medium">
                Player
              </th>
              <th scope="col" className="hidden py-3 pr-3 font-medium sm:table-cell">
                Rank
              </th>
              <th scope="col" className="py-3 pr-3 text-right font-medium sm:pr-4">
                Points
              </th>
              <th scope="col" className="hidden py-3 pr-4 text-right font-medium md:table-cell">
                Record
              </th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row, index) => {
              const rank = getRankInfo(row.points)
              const isMe = profile?.id === row.id
              return (
                <tr
                  key={row.id}
                  className={cn(
                    'border-b border-border/60 transition-colors last:border-b-0',
                    isMe ? 'bg-primary/10' : 'hover:bg-secondary/30',
                  )}
                >
                  <td
                    className={cn(
                      'py-3 pr-1 pl-4 font-mono text-sm tabular-nums',
                      index < 3 ? 'font-semibold text-foreground' : 'text-muted-foreground',
                    )}
                  >
                    {index + 1}
                  </td>
                  <td className="py-3 pr-3">
                    <div className="flex min-w-0 items-center gap-2">
                      <span className="truncate font-medium text-foreground">{row.username}</span>
                      {isMe && (
                        <span className="rounded-full border border-primary/40 bg-primary/10 px-2 py-0.5 font-mono text-[10px] tracking-widest text-primary uppercase">
                          You
                        </span>
                      )}
                      <span className="text-xs text-muted-foreground sm:hidden">
                        {rank.tier.name}
                      </span>
                    </div>
                    <p className="mt-0.5 text-xs text-muted-foreground tabular-nums md:hidden">
                      {row.wins}W · {row.draws}D · {row.losses}L
                    </p>
                  </td>
                  <td className="hidden py-3 pr-3 sm:table-cell">
                    <span className="inline-flex items-center gap-2 text-sm text-muted-foreground">
                      <RankEmblem tier={rank.tier.key} size={20} />
                      {rank.tier.name}
                    </span>
                  </td>
                  <td className="py-3 pr-3 text-right font-display text-lg font-bold tabular-nums sm:pr-4">
                    {row.points}
                  </td>
                  <td className="hidden py-3 pr-4 text-right font-mono text-xs text-muted-foreground tabular-nums md:table-cell">
                    {row.wins}W · {row.draws}D · {row.losses}L
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>
    </div>
  )
}
