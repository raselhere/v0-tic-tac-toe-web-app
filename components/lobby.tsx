'use client'

import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react'
import { useRouter } from 'next/navigation'
import useSWR from 'swr'
import { ArrowRight, Loader2, Plus, Radio, Users } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { useAuthDialog } from '@/components/account/auth-provider'
import { CasualModes } from '@/components/lobby/casual-modes'
import { QuickPlayZone } from '@/components/lobby/quick-play-zone'
import { WaitingDots } from '@/components/game/waiting-dots'
import { RankEmblem } from '@/components/rank/rank-emblem'
import { SiteHeader } from '@/components/site-header'
import { useAccount } from '@/hooks/use-account'
import {
  cleanName,
  describeGameError,
  firstRow,
  formatTableAge,
  NAME_MAX_LENGTH,
  normalizeRoomCode,
  ROOM_CODE_LENGTH,
  type OpenMatch,
} from '@/lib/game'
import { loadIdentity, saveIdentity, type PlayerIdentity } from '@/lib/player'
import { getRankInfo } from '@/lib/ranks'
import { playClick, playInvalid } from '@/lib/sound'
import { createClient } from '@/lib/supabase/client'

async function fetchOpenMatches(): Promise<OpenMatch[]> {
  const supabase = createClient()
  const { data, error } = await supabase
    .from('matches')
    .select('id, code, x_name, created_at')
    .eq('status', 'waiting')
    .order('created_at', { ascending: false })
    .limit(12)

  if (error) throw error
  return (data ?? []) as OpenMatch[]
}

export function Lobby() {
  const router = useRouter()
  const supabase = useMemo(() => createClient(), [])
  const { profile, isLoading: accountLoading } = useAccount()
  const { openAuth } = useAuthDialog()

  const [identity, setIdentity] = useState<PlayerIdentity | null>(null)
  const [name, setName] = useState('')
  const [joinCode, setJoinCode] = useState('')
  const [busy, setBusy] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)

  const {
    data: openMatches = [],
    error: matchesError,
    isLoading: loadingMatches,
    mutate: mutateOpenMatches,
  } = useSWR<OpenMatch[]>('open-matches', fetchOpenMatches, {
    refreshInterval: 10000,
    revalidateOnFocus: true,
    dedupingInterval: 1500,
  })

  useEffect(() => {
    const loaded = loadIdentity()
    setIdentity(loaded)
    setName(loaded.name)
  }, [])

  useEffect(() => {
    const channel = supabase
      .channel('lobby-open-matches')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'matches' },
        () => {
          void mutateOpenMatches()
        },
      )
      .subscribe()

    return () => {
      void supabase.removeChannel(channel)
    }
  }, [mutateOpenMatches, supabase])

  const handleNameChange = useCallback(
    (value: string) => {
      setName(value)
      if (identity) {
        const nextIdentity = { ...identity, name: cleanName(value) }
        saveIdentity(nextIdentity)
        setIdentity(nextIdentity)
      }
    },
    [identity],
  )

  const requireIdentity = useCallback((): PlayerIdentity | null => {
    if (!identity) return null

    if (profile) {
      return { ...identity, name: profile.username }
    }

    const cleaned = cleanName(name)
    if (!cleaned) {
      setError("Add a name first so your opponent knows who they're playing.")
      playInvalid()
      return null
    }
    const nextIdentity = { ...identity, name: cleaned }
    saveIdentity(nextIdentity)
    setIdentity(nextIdentity)
    return nextIdentity
  }, [identity, name, profile])

  const handleCreate = useCallback(async () => {
    if (busy) return
    setError(null)
    const who = requireIdentity()
    if (!who) return

    setBusy('create')
    playClick()
    const { data, error: rpcError } = await supabase.rpc('create_match', {
      p_name: who.name,
      p_token: who.token,
    })

    if (rpcError) {
      setBusy(null)
      setError(describeGameError(rpcError.message))
      playInvalid()
      return
    }

    const created = firstRow<{ code: string }>(data)
    router.push(`/match/${created.code}`)
  }, [busy, requireIdentity, router, supabase])

  const handleJoinByCode = useCallback(
    async (event: FormEvent<HTMLFormElement>) => {
      event.preventDefault()
      if (busy) return
      setError(null)
      const who = requireIdentity()
      if (!who) return

      const normalized = normalizeRoomCode(joinCode)
      if (normalized.length !== ROOM_CODE_LENGTH) {
        setError('Table codes are six characters long.')
        playInvalid()
        return
      }

      setBusy('join')
      playClick()
      const { error: rpcError } = await supabase.rpc('join_match', {
        p_code: normalized,
        p_name: who.name,
        p_token: who.token,
      })

      if (rpcError) {
        setBusy(null)
        setError(describeGameError(rpcError.message))
        playInvalid()
        return
      }

      router.push(`/match/${normalized}`)
    },
    [busy, joinCode, requireIdentity, router, supabase],
  )

  const handleJoinTable = useCallback(
    async (table: OpenMatch) => {
      if (busy) return
      setError(null)
      const who = requireIdentity()
      if (!who) return

      setBusy(`table:${table.id}`)
      playClick()
      const { error: rpcError } = await supabase.rpc('join_match', {
        p_code: table.code,
        p_name: who.name,
        p_token: who.token,
      })

      if (rpcError) {
        setBusy(null)
        setError(describeGameError(rpcError.message))
        playInvalid()
        void mutateOpenMatches()
        return
      }

      router.push(`/match/${table.code}`)
    },
    [busy, mutateOpenMatches, requireIdentity, router, supabase],
  )

  const rank = profile ? getRankInfo(profile.points) : null

  return (
    <main className="relative min-h-svh overflow-hidden bg-background text-foreground">
      <div aria-hidden="true" className="bg-dot-grid pointer-events-none absolute inset-0 opacity-60" />

      <div className="relative">
        <SiteHeader />

        <div className="mx-auto w-full max-w-6xl px-5 pb-16 md:px-8">
          <section className="pt-2 sm:pt-6">
            <p className="inline-flex items-center gap-2 font-mono text-[11px] tracking-[0.3em] text-muted-foreground uppercase">
              <span className="relative flex size-2">
                <span className="absolute inline-flex size-full animate-ping rounded-full bg-mark-x opacity-60" />
                <span className="relative inline-flex size-2 rounded-full bg-mark-x" />
              </span>
              Online multiplayer · ranked ladder
            </p>
            <h1 className="mt-4 font-display text-5xl leading-[0.95] font-bold tracking-tight text-balance sm:text-7xl">
              Tic-Tac-Toe, <span className="text-mark-x">live</span>.
            </h1>
            <p className="mt-4 max-w-2xl text-base leading-relaxed text-muted-foreground text-pretty sm:text-lg">
              Queue for a ranked match, invite a friend with a six-letter code, spar with the AI, or
              pass the device for an offline round.
            </p>
          </section>

          <section aria-label="Player profile" className="mt-7">
            {accountLoading ? (
              <div
                aria-hidden="true"
                className="h-[92px] animate-pulse rounded-2xl border border-border bg-card/50"
              />
            ) : profile && rank ? (
              <div className="flex flex-col gap-4 rounded-2xl border border-border bg-card/60 p-4 sm:flex-row sm:items-center sm:justify-between sm:gap-8 sm:p-5">
                <div className="flex min-w-0 items-center gap-3">
                  <RankEmblem tier={rank.tier.key} size={40} />
                  <div className="min-w-0">
                    <p className="truncate font-display text-base font-semibold">
                      Playing as {profile.username}
                    </p>
                    <p className="text-sm text-muted-foreground">
                      {rank.tier.name} · {profile.points} pts · {profile.wins}W {profile.draws}D{' '}
                      {profile.losses}L
                    </p>
                  </div>
                </div>
                <div className="w-full sm:w-56">
                  <div className="flex items-center justify-between text-[11px] text-muted-foreground">
                    <span>{rank.next ? `Next: ${rank.next.name}` : 'Top tier reached'}</span>
                    {rank.next && <span>{rank.pointsToNext} pts to go</span>}
                  </div>
                  <div
                    className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-secondary"
                    aria-hidden="true"
                  >
                    <div
                      className="h-full rounded-full bg-primary"
                      style={{ width: `${Math.round(rank.progress * 100)}%` }}
                    />
                  </div>
                </div>
              </div>
            ) : (
              <div className="flex flex-col gap-4 rounded-2xl border border-border bg-card/60 p-4 sm:flex-row sm:items-end sm:justify-between sm:gap-6 sm:p-5">
                <div className="min-w-0 flex-1 sm:max-w-sm">
                  <Label
                    htmlFor="player-name"
                    className="text-xs font-medium tracking-[0.18em] text-muted-foreground uppercase"
                  >
                    Playing as a guest
                  </Label>
                  <Input
                    id="player-name"
                    value={name}
                    onChange={(event) => handleNameChange(event.target.value)}
                    maxLength={NAME_MAX_LENGTH}
                    placeholder="Your name"
                    autoComplete="nickname"
                    className="mt-2 h-12 rounded-xl border-border bg-background/60 px-4 text-base"
                  />
                  <p className="mt-1.5 text-xs leading-relaxed text-muted-foreground">
                    Guests can open private tables. Create an account to play ranked Quick Play.
                  </p>
                </div>
                <div className="flex shrink-0 flex-wrap gap-2">
                  <Button
                    type="button"
                    onClick={() => openAuth('signup')}
                    className="h-11 rounded-xl px-5 font-semibold"
                  >
                    Create account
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
              </div>
            )}
          </section>

          <section aria-label="Ranked Quick Play" className="mt-8 grid gap-4 sm:grid-cols-2">
            <QuickPlayZone />
          </section>

          <section aria-labelledby="casual-heading" className="mt-10">
            <p className="font-mono text-[11px] tracking-[0.28em] text-muted-foreground uppercase">
              Casual
            </p>
            <h2
              id="casual-heading"
              className="mt-1.5 font-display text-2xl font-semibold tracking-tight"
            >
              Off the ladder
            </h2>
            <div className="mt-4">
              <CasualModes />
            </div>
          </section>

          <section aria-labelledby="private-heading" className="mt-10">
            <p className="font-mono text-[11px] tracking-[0.28em] text-muted-foreground uppercase">
              Private tables
            </p>
            <h2
              id="private-heading"
              className="mt-1.5 font-display text-2xl font-semibold tracking-tight"
            >
              Play with a friend
            </h2>
            <p className="mt-1 text-sm text-muted-foreground">
              Six-letter codes let anyone drop into your table. Private rounds never affect rank
              points.
            </p>

            {error && (
              <p
                role="alert"
                className="mt-4 max-w-md rounded-xl border border-destructive/40 bg-destructive/10 px-3.5 py-2.5 text-sm leading-relaxed text-destructive"
              >
                {error}
              </p>
            )}

            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              <div className="flex flex-col rounded-2xl border border-border bg-card/70 p-5">
                <div className="flex items-center justify-between gap-3">
                  <h3 className="font-display text-lg font-semibold">Create a table</h3>
                  <span className="rounded-full border border-mark-x/30 bg-mark-x/10 px-2.5 py-0.5 font-mono text-[10px] tracking-widest text-mark-x uppercase">
                    Play X
                  </span>
                </div>
                <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">
                  You get X and open the first round. Share the code once the table is up.
                </p>
                <Button
                  type="button"
                  onClick={handleCreate}
                  disabled={busy !== null}
                  className="mt-5 h-12 w-full rounded-xl text-base font-semibold"
                >
                  {busy === 'create' ? <Loader2 className="animate-spin" /> : <Plus />}
                  Create table
                </Button>
              </div>

              <form
                onSubmit={handleJoinByCode}
                className="flex flex-col rounded-2xl border border-border bg-card/70 p-5"
              >
                <div className="flex items-center justify-between gap-3">
                  <h3 className="font-display text-lg font-semibold">Join with a code</h3>
                  <span className="rounded-full border border-mark-o/30 bg-mark-o/10 px-2.5 py-0.5 font-mono text-[10px] tracking-widest text-mark-o uppercase">
                    Play O
                  </span>
                </div>
                <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">
                  Got a six-letter code? Jump straight into that table.
                </p>
                <div className="mt-5 flex gap-2">
                  <Input
                    value={joinCode}
                    onChange={(event) => setJoinCode(normalizeRoomCode(event.target.value))}
                    placeholder="ABC123"
                    aria-label="Table code"
                    autoCapitalize="characters"
                    autoComplete="off"
                    spellCheck={false}
                    className="h-12 flex-1 rounded-xl border-border bg-background/60 text-center font-mono text-lg font-semibold tracking-[0.3em] placeholder:text-muted-foreground/40"
                  />
                  <Button
                    type="submit"
                    disabled={busy !== null}
                    className="h-12 rounded-xl bg-mark-o px-5 font-semibold text-background hover:bg-mark-o/90"
                  >
                    {busy === 'join' ? <Loader2 className="animate-spin" /> : <ArrowRight />}
                    Join
                  </Button>
                </div>
              </form>
            </div>
          </section>

          <section aria-labelledby="open-tables-heading" className="mt-10">
            <div className="flex items-end justify-between gap-4">
              <div>
                <p className="font-mono text-[11px] tracking-[0.28em] text-muted-foreground uppercase">
                  Live rooms
                </p>
                <h2
                  id="open-tables-heading"
                  className="mt-1.5 font-display text-2xl font-semibold tracking-tight"
                >
                  Open tables
                </h2>
                <p className="mt-1 text-sm text-muted-foreground">
                  Private rooms waiting for a second player.
                </p>
              </div>
              {!loadingMatches && openMatches.length > 0 && (
                <span className="inline-flex items-center gap-1.5 font-mono text-[11px] tracking-[0.2em] text-mark-x uppercase">
                  <Radio className="size-3.5" /> {openMatches.length} open
                </span>
              )}
            </div>

            <ul className="mt-4 flex flex-col gap-2.5">
              {loadingMatches && openMatches.length === 0 ? (
                <>
                  <li className="h-[66px] animate-pulse rounded-2xl border border-border bg-card/50" />
                  <li className="h-[66px] animate-pulse rounded-2xl border border-border bg-card/50" />
                </>
              ) : matchesError ? (
                <li className="rounded-2xl border border-border bg-card/60 px-4 py-5 text-sm text-muted-foreground">
                  Couldn&apos;t load open tables right now. New tables still work — start one above.
                </li>
              ) : openMatches.length === 0 ? (
                <li className="rounded-2xl border border-dashed border-border bg-card/40 px-5 py-7 text-center">
                  <p className="text-sm font-medium text-foreground">No open tables right now.</p>
                  <p className="mt-1 text-sm text-muted-foreground">
                    Start one above — it&apos;ll appear here for anyone looking for a game.
                  </p>
                </li>
              ) : (
                openMatches.map((table, index) => (
                  <li
                    key={table.id}
                    className="flex items-center gap-3 rounded-2xl border border-border bg-card/70 px-4 py-3 duration-300 animate-in fade-in-0 slide-in-from-bottom-1"
                    style={{ animationDelay: `${index * 40}ms`, animationFillMode: 'backwards' }}
                  >
                    <span className="rounded-lg border border-border bg-background/60 px-2.5 py-1 font-mono text-sm font-semibold tracking-[0.18em] text-foreground">
                      {table.code}
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate font-medium text-foreground">
                        {table.x_name ?? 'Player'}&apos;s table
                      </p>
                      <p className="mt-0.5 flex items-center gap-1.5 text-xs text-muted-foreground">
                        <span className="relative flex size-1.5">
                          <span className="absolute inline-flex size-full animate-ping rounded-full bg-mark-x opacity-70" />
                          <span className="relative inline-flex size-1.5 rounded-full bg-mark-x" />
                        </span>
                        Waiting for opponent · {formatTableAge(table.created_at)}
                      </p>
                    </div>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => handleJoinTable(table)}
                      disabled={busy !== null}
                      className="h-9 rounded-xl border-mark-o/40 bg-mark-o/10 px-4 font-semibold text-mark-o hover:bg-mark-o/20 hover:text-mark-o"
                    >
                      {busy === `table:${table.id}` ? <Loader2 className="animate-spin" /> : <Users />}
                      Join
                    </Button>
                  </li>
                ))
              )}
            </ul>
          </section>

          <footer className="mt-12 flex items-center gap-2 text-xs leading-relaxed text-muted-foreground">
            <WaitingDots className="text-muted-foreground" />
            Three in a row takes the round. Rounds alternate who opens — Quick Play rounds settle
            rank points.
          </footer>
        </div>
      </div>
    </main>
  )
}
