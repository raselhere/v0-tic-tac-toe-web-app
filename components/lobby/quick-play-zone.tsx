'use client'

import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useRouter } from 'next/navigation'
import { Loader2, Radar, X } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog'
import { useAuthDialog } from '@/components/account/auth-provider'
import { WaitingDots } from '@/components/game/waiting-dots'
import { RankEmblem } from '@/components/rank/rank-emblem'
import { useAccount } from '@/hooks/use-account'
import { loadIdentity } from '@/lib/player'
import { getRankInfo, RANK_POINTS } from '@/lib/ranks'
import { playClick, playNotify } from '@/lib/sound'
import { createClient } from '@/lib/supabase/client'
import { cn } from '@/lib/utils'

interface QuickPlayResult {
  status: 'waiting' | 'matched'
  code?: string
  waiting?: number
}

const POLL_INTERVAL_MS = 2200

function formatElapsed(totalSeconds: number): string {
  const minutes = Math.floor(totalSeconds / 60)
  const seconds = totalSeconds % 60
  return `${minutes}:${seconds.toString().padStart(2, '0')}`
}

function describeQueueError(message: string): string {
  if (message.includes('auth_required')) return 'Sign in again to join the queue.'
  if (message.includes('invalid_player_token')) {
    return 'Your player session expired. Refresh the page and try again.'
  }
  return 'Quick Play hit a snag. Please try again.'
}

function PointStrip({ className }: { className?: string }) {
  const items = [
    { label: 'Win', value: RANK_POINTS.win },
    { label: 'Draw', value: RANK_POINTS.draw },
    { label: 'Loss', value: RANK_POINTS.loss },
  ]

  return (
    <ul className={cn('flex flex-wrap items-center gap-2', className)}>
      {items.map((item) => (
        <li
          key={item.label}
          className="inline-flex items-center gap-1.5 rounded-full border border-border bg-background/50 px-3 py-1 font-mono text-[11px] tracking-wider text-muted-foreground uppercase"
        >
          {item.label}
          <span className="font-semibold text-foreground tabular-nums">
            {item.value > 0 ? `+${item.value}` : `−${Math.abs(item.value)}`}
          </span>
        </li>
      ))}
    </ul>
  )
}

export function QuickPlayZone() {
  const router = useRouter()
  const supabase = useMemo(() => createClient(), [])
  const { profile, isLoading } = useAccount()
  const { openAuth } = useAuthDialog()

  const [searching, setSearching] = useState(false)
  const [starting, setStarting] = useState(false)
  const [waiting, setWaiting] = useState(0)
  const [elapsed, setElapsed] = useState(0)
  const [error, setError] = useState<string | null>(null)

  const searchingRef = useRef(false)
  const startingRef = useRef(false)

  const cancelQueue = useCallback(async () => {
    searchingRef.current = false
    setSearching(false)
    setWaiting(0)
    try {
      await supabase.rpc('quick_play_cancel')
    } catch {
      // A stale queue row expires server-side after 20 seconds anyway.
    }
  }, [supabase])

  const handleCancel = useCallback(() => {
    playClick()
    void cancelQueue()
  }, [cancelQueue])

  const beginSearch = useCallback(async () => {
    if (!profile || searchingRef.current || startingRef.current) return
    startingRef.current = true
    setStarting(true)
    setError(null)
    playClick()
    try {
      // Clear any leftover matched entry so every search starts from a clean row.
      await supabase.rpc('quick_play_cancel')
    } catch {
      // Non-fatal: quick_play expires stale rows on its own.
    } finally {
      startingRef.current = false
      setStarting(false)
    }
    setElapsed(0)
    setWaiting(0)
    searchingRef.current = true
    setSearching(true)
  }, [profile, supabase])

  useEffect(() => {
    if (!searching || !profile) return

    let cancelled = false
    let timer: number | undefined
    const identity = loadIdentity()

    const poll = async () => {
      const { data, error: rpcError } = await supabase.rpc('quick_play', {
        p_token: identity.token,
        p_name: profile.username,
      })
      if (cancelled) return

      if (rpcError) {
        searchingRef.current = false
        setSearching(false)
        setError(describeQueueError(rpcError.message))
        return
      }

      const result = (Array.isArray(data) ? data[0] : data) as QuickPlayResult | null
      if (result?.status === 'matched' && result.code) {
        searchingRef.current = false
        setSearching(false)
        playNotify()
        router.push(`/match/${result.code}`)
        return
      }

      setWaiting(result?.waiting ?? 0)
      timer = window.setTimeout(() => {
        void poll()
      }, POLL_INTERVAL_MS)
    }

    void poll()

    return () => {
      cancelled = true
      if (timer) window.clearTimeout(timer)
    }
  }, [profile, router, searching, supabase])

  // If the account session drops mid-search, leave the queue instead of spinning forever.
  useEffect(() => {
    if (searching && !profile) void cancelQueue()
  }, [cancelQueue, profile, searching])

  // Best-effort cleanup when the lobby unmounts (e.g. browser back) mid-search.
  useEffect(() => {
    return () => {
      if (searchingRef.current) {
        searchingRef.current = false
        void supabase.rpc('quick_play_cancel')
      }
    }
  }, [supabase])

  useEffect(() => {
    if (!searching) return
    const interval = window.setInterval(() => {
      setElapsed((value) => value + 1)
    }, 1000)
    return () => window.clearInterval(interval)
  }, [searching])

  const rank = profile ? getRankInfo(profile.points) : null

  if (isLoading) {
    return (
      <div
        aria-hidden="true"
        className="h-56 animate-pulse rounded-2xl border border-border bg-card/50 sm:col-span-2"
      />
    )
  }

  if (!profile || !rank) {
    return (
      <article className="rounded-2xl border border-border bg-card/70 p-5 sm:col-span-2 sm:p-6">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <span className="flex size-11 items-center justify-center rounded-2xl border border-mark-x/30 bg-mark-x/10 text-mark-x">
              <Radar className="size-5" />
            </span>
            <div>
              <h2 className="font-display text-xl font-semibold tracking-tight">Quick Play</h2>
              <p className="text-sm text-muted-foreground">Ranked matchmaking, one tap</p>
            </div>
          </div>
          <span className="rounded-full border border-primary/35 bg-primary/10 px-2.5 py-1 font-mono text-[10px] tracking-[0.2em] text-primary uppercase">
            Ranked
          </span>
        </div>

        <p className="mt-4 max-w-xl text-sm leading-relaxed text-muted-foreground">
          Get paired with another signed-in player. Every round you finish moves your points up or
          down the ladder.
        </p>
        <PointStrip className="mt-4" />

        <div className="mt-5 flex flex-wrap gap-2">
          <Button
            type="button"
            onClick={() => openAuth('signup')}
            className="h-11 rounded-xl px-5 font-semibold"
          >
            Create account to play
          </Button>
          <Button
            type="button"
            variant="outline"
            onClick={() => openAuth('signin')}
            className="h-11 rounded-xl border-border bg-background/50 px-5 font-semibold hover:bg-secondary/60"
          >
            Sign in
          </Button>
        </div>
      </article>
    )
  }

  const queueMessage =
    waiting > 1
      ? `${waiting - 1} other player${waiting - 1 === 1 ? '' : 's'} in the queue`
      : 'You are first in the queue'

  return (
    <>
      <article className="rounded-2xl border border-primary/25 bg-card/70 p-5 sm:col-span-2 sm:p-6">
        <div className="flex flex-col gap-6 md:flex-row md:items-center md:justify-between">
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
              <span className="flex size-11 items-center justify-center rounded-2xl border border-primary/30 bg-primary/10 text-primary">
                <Radar className="size-5" />
              </span>
              <h2 className="font-display text-xl font-semibold tracking-tight">Quick Play</h2>
              <span className="rounded-full border border-primary/35 bg-primary/10 px-2.5 py-1 font-mono text-[10px] tracking-[0.2em] text-primary uppercase">
                Ranked
              </span>
            </div>
            <p className="mt-3 max-w-lg text-sm leading-relaxed text-muted-foreground">
              Paired against another signed-in player chasing the same climb. Points settle the
              moment a round ends.
            </p>
            <PointStrip className="mt-4" />
            {error && (
              <p role="alert" className="mt-3 text-sm text-destructive">
                {error}
              </p>
            )}
          </div>

          <div className="flex w-full shrink-0 flex-col gap-3 rounded-2xl border border-border bg-background/50 p-4 md:w-64">
            <div className="flex items-center gap-3">
              <RankEmblem tier={rank.tier.key} size={40} />
              <div className="min-w-0">
                <p className="truncate font-display text-lg leading-tight font-bold">
                  {profile.username}
                </p>
                <p className="text-xs text-muted-foreground">
                  {rank.tier.name} · {profile.points} pts
                </p>
              </div>
            </div>
            <div>
              <div className="flex items-center justify-between text-[11px] text-muted-foreground">
                <span>{rank.tier.name}</span>
                <span>
                  {rank.next ? `${rank.pointsToNext} pts to ${rank.next.name}` : 'Top tier'}
                </span>
              </div>
              <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-secondary" aria-hidden="true">
                <div
                  className="h-full rounded-full bg-primary"
                  style={{ width: `${Math.round(rank.progress * 100)}%` }}
                />
              </div>
            </div>
            <Button
              type="button"
              onClick={() => void beginSearch()}
              disabled={starting}
              className="h-11 w-full rounded-xl font-semibold"
            >
              {starting ? <Loader2 className="animate-spin" /> : <Radar />}
              Find match
            </Button>
          </div>
        </div>
      </article>

      <Dialog
        open={searching}
        onOpenChange={(nextOpen) => {
          if (!nextOpen) handleCancel()
        }}
      >
        <DialogContent
          showCloseButton={false}
          className="gap-0 rounded-3xl border-border bg-card p-6 text-center sm:max-w-sm"
        >
          <div className="relative mx-auto flex size-32 items-center justify-center rounded-full border border-border bg-background/60">
            <span aria-hidden="true" className="absolute inset-3 rounded-full border border-border/80" />
            <span aria-hidden="true" className="absolute inset-7 rounded-full border border-border/70" />
            <span
              aria-hidden="true"
              className="search-sweep absolute inset-0 rounded-full"
              style={{
                background:
                  'conic-gradient(from 0deg, transparent 0deg, color-mix(in oklab, var(--mark-x) 38%, transparent) 64deg, transparent 112deg)',
              }}
            />
            <span className="relative">
              <RankEmblem tier={rank.tier.key} size={40} />
            </span>
          </div>

          <DialogTitle className="mt-5 font-display text-2xl font-bold tracking-tight">
            Finding an opponent
            <WaitingDots className="ml-2 inline-flex align-middle" />
          </DialogTitle>
          <DialogDescription
            aria-live="polite"
            className="mt-1.5 text-sm leading-relaxed text-muted-foreground"
          >
            {queueMessage} · {formatElapsed(elapsed)} elapsed
          </DialogDescription>

          <p className="mt-4 font-mono text-[11px] tracking-[0.14em] text-muted-foreground uppercase">
            Win +{RANK_POINTS.win} · Draw +{RANK_POINTS.draw} · Loss −{Math.abs(RANK_POINTS.loss)}
          </p>

          <Button
            type="button"
            variant="outline"
            onClick={handleCancel}
            className="mt-5 h-11 w-full rounded-xl border-border bg-background/60 font-semibold hover:bg-secondary/60"
          >
            <X /> Cancel search
          </Button>
        </DialogContent>
      </Dialog>
    </>
  )
}
