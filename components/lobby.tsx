'use client'

import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react'
import { useRouter } from 'next/navigation'
import useSWR from 'swr'
import { ArrowRight, Loader2, Plus, Radio, Users } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { MarkGlyph } from '@/components/game/mark-glyph'
import { SoundToggle } from '@/components/game/sound-toggle'
import { WaitingDots } from '@/components/game/waiting-dots'
import { createClient } from '@/lib/supabase/client'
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
import { playClick, playInvalid } from '@/lib/sound'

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
  }, [identity, name])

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

  return (
    <main className="relative min-h-svh overflow-hidden bg-background text-foreground">
      <div aria-hidden="true" className="bg-dot-grid pointer-events-none absolute inset-0 opacity-60" />

      <div className="relative mx-auto flex w-full max-w-3xl flex-col px-5 pb-16 sm:px-8">
        <header className="flex items-center justify-between py-6">
          <div className="flex items-center gap-2.5">
            <span className="flex size-9 items-center justify-center gap-0.5 rounded-xl border border-border bg-card/80">
              <MarkGlyph mark="X" className="size-3.5" />
              <MarkGlyph mark="O" className="size-3.5" />
            </span>
            <span className="font-display text-sm font-semibold tracking-[0.22em] text-muted-foreground uppercase">
              Live tables
            </span>
          </div>
          <SoundToggle />
        </header>

        <section className="pt-6 sm:pt-12">
          <p className="inline-flex items-center gap-2 font-mono text-[11px] tracking-[0.3em] text-muted-foreground uppercase">
            <span className="relative flex size-2">
              <span className="absolute inline-flex size-full animate-ping rounded-full bg-mark-x opacity-60" />
              <span className="relative inline-flex size-2 rounded-full bg-mark-x" />
            </span>
            Online multiplayer
          </p>
          <h1 className="mt-4 font-display text-5xl leading-[0.95] font-bold tracking-tight text-balance sm:text-7xl">
            Tic-Tac-Toe, <span className="text-mark-x">live</span>.
          </h1>
          <p className="mt-4 max-w-xl text-base leading-relaxed text-muted-foreground text-pretty sm:text-lg">
            Open a table, send the six-letter code, and trade moves in real time. No accounts, no
            installs — just a link.
          </p>

          <div className="mt-8 max-w-sm">
            <Label
              htmlFor="player-name"
              className="text-xs font-medium tracking-[0.18em] text-muted-foreground uppercase"
            >
              Playing as
            </Label>
            <Input
              id="player-name"
              value={name}
              onChange={(event) => handleNameChange(event.target.value)}
              maxLength={NAME_MAX_LENGTH}
              placeholder="Your name"
              autoComplete="nickname"
              className="mt-2 h-12 rounded-xl border-border bg-card/80 px-4 text-base"
            />
          </div>

          {error && (
            <p
              role="alert"
              className="mt-4 max-w-md rounded-xl border border-destructive/40 bg-destructive/10 px-3.5 py-2.5 text-sm leading-relaxed text-destructive"
            >
              {error}
            </p>
          )}

          <div className="mt-6 grid gap-4 sm:grid-cols-2">
            <div className="flex flex-col rounded-2xl border border-border bg-card/70 p-5">
              <div className="flex items-center justify-between gap-3">
                <h2 className="font-display text-lg font-semibold">Start a table</h2>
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
                <h2 className="font-display text-lg font-semibold">Join with a code</h2>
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

        <section className="mt-10" aria-labelledby="open-tables-heading">
          <div className="flex items-end justify-between gap-4">
            <div>
              <h2 id="open-tables-heading" className="font-display text-xl font-semibold tracking-tight">
                Open tables
              </h2>
              <p className="mt-0.5 text-sm text-muted-foreground">
                Live rooms waiting for a second player.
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
          Three in a row takes the round. Rounds alternate who moves first.
        </footer>
      </div>
    </main>
  )
}
