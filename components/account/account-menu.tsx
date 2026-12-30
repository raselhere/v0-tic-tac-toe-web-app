'use client'

import { useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { ChevronDown, Loader2, LogOut, Trophy } from 'lucide-react'
import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { useAuthDialog } from '@/components/account/auth-provider'
import { RankEmblem } from '@/components/rank/rank-emblem'
import { useAccount } from '@/hooks/use-account'
import { getRankInfo } from '@/lib/ranks'
import { playClick } from '@/lib/sound'

export function AccountMenu() {
  const { profile, isLoading, refresh } = useAccount()
  const { openAuth } = useAuthDialog()
  const router = useRouter()
  const [loggingOut, setLoggingOut] = useState(false)

  if (isLoading) {
    return (
      <span
        aria-hidden="true"
        className="block h-9 w-24 animate-pulse rounded-xl border border-border bg-card/50"
      />
    )
  }

  if (!profile) {
    return (
      <div className="flex items-center gap-1.5">
        <Button
          type="button"
          variant="ghost"
          size="sm"
          onClick={() => openAuth('signin')}
          className="h-9 rounded-xl px-3 text-sm font-medium text-muted-foreground hover:text-foreground"
        >
          Sign in
        </Button>
        <Button
          type="button"
          size="sm"
          onClick={() => openAuth('signup')}
          className="hidden h-9 rounded-xl px-3.5 text-sm font-semibold sm:inline-flex"
        >
          Create account
        </Button>
      </div>
    )
  }

  const rank = getRankInfo(profile.points)

  async function handleLogout() {
    if (loggingOut) return
    setLoggingOut(true)
    playClick()
    try {
      await fetch('/api/auth/logout', { method: 'POST' })
    } catch {
      // Even if the request fails, clear the local view so the user isn't stuck.
    }
    await refresh(null, { revalidate: false })
    setLoggingOut(false)
    router.push('/')
  }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button
          type="button"
          aria-label={`Account menu for ${profile.username}`}
          className="inline-flex h-9 items-center gap-2 rounded-xl border border-border bg-card/70 px-2.5 text-sm font-semibold transition-colors hover:border-foreground/25 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <RankEmblem tier={rank.tier.key} size={20} />
          <span className="hidden max-w-[120px] truncate sm:inline">{profile.username}</span>
          <ChevronDown className="size-3.5 text-muted-foreground" />
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-64 border-border bg-popover p-1.5">
        <DropdownMenuLabel className="p-2 font-normal">
          <div className="flex items-center gap-2.5">
            <RankEmblem tier={rank.tier.key} size={32} />
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold text-foreground">{profile.username}</p>
              <p className="text-xs text-muted-foreground">
                {rank.tier.name} · {profile.points} pts
              </p>
            </div>
          </div>
          <div className="mt-2.5">
            <div className="flex items-center justify-between text-[11px] text-muted-foreground">
              <span>Progress</span>
              <span>
                {rank.next ? `${rank.pointsToNext} pts to ${rank.next.name}` : 'Top tier reached'}
              </span>
            </div>
            <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-secondary">
              <div
                className="h-full rounded-full bg-foreground/70"
                style={{ width: `${Math.round(rank.progress * 100)}%` }}
              />
            </div>
          </div>
        </DropdownMenuLabel>
        <DropdownMenuSeparator className="bg-border" />
        <DropdownMenuItem asChild className="cursor-pointer">
          <Link href="/leaderboard">
            <Trophy /> Leaderboard
          </Link>
        </DropdownMenuItem>
        <DropdownMenuItem
          onSelect={(event) => {
            event.preventDefault()
            void handleLogout()
          }}
          className="cursor-pointer text-destructive focus:text-destructive"
        >
          {loggingOut ? <Loader2 className="animate-spin" /> : <LogOut />}
          Log out
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
