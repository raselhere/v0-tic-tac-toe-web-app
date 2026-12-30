'use client'

import type { FormEvent } from 'react'
import { Check, Copy, Link2, Loader2, UserPlus } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { WaitingDots } from '@/components/game/waiting-dots'
import { NAME_MAX_LENGTH } from '@/lib/game'

const OVERLAY_SHELL =
  'absolute inset-0 z-20 flex items-center justify-center rounded-[1.75rem] border border-border/80 bg-background/85 p-4 backdrop-blur-md animate-in fade-in-0 duration-300 sm:p-6'

type CopyKind = 'code' | 'link' | null

export function WaitingOverlay({
  code,
  copied,
  onCopyCode,
  onCopyLink,
}: {
  code: string
  copied: CopyKind
  onCopyCode: () => void
  onCopyLink: () => void
}) {
  return (
    <div className={OVERLAY_SHELL} role="status" aria-live="polite">
      <div className="w-full max-w-[320px] text-center duration-300 animate-in zoom-in-95">
        <div className="mx-auto mb-4 flex size-12 items-center justify-center rounded-2xl border border-mark-x/30 bg-mark-x/10">
          <span className="relative flex size-2.5">
            <span className="absolute inline-flex size-full animate-ping rounded-full bg-mark-x opacity-70" />
            <span className="relative inline-flex size-2.5 rounded-full bg-mark-x" />
          </span>
        </div>

        <h2 className="font-display text-xl font-semibold tracking-tight">
          Waiting for an opponent
        </h2>
        <p className="mt-1 text-sm text-muted-foreground">
          Share this code. The game starts the moment someone joins.
        </p>

        <div className="mt-4 rounded-2xl border border-dashed border-border bg-card/80 px-4 py-3">
          <p className="text-[10px] font-medium tracking-[0.24em] text-muted-foreground uppercase">
            Table code
          </p>
          <p className="mt-1 font-mono text-3xl font-semibold tracking-[0.35em] text-foreground">
            {code}
          </p>
        </div>

        <div className="mt-4 grid grid-cols-2 gap-2">
          <Button
            type="button"
            variant="outline"
            onClick={onCopyCode}
            className="h-10 rounded-xl border-border bg-card/60 hover:bg-secondary/60"
          >
            {copied === 'code' ? <Check /> : <Copy />}
            {copied === 'code' ? 'Copied' : 'Copy code'}
          </Button>
          <Button
            type="button"
            variant="outline"
            onClick={onCopyLink}
            className="h-10 rounded-xl border-border bg-card/60 hover:bg-secondary/60"
          >
            {copied === 'link' ? <Check /> : <Link2 />}
            {copied === 'link' ? 'Copied' : 'Copy link'}
          </Button>
        </div>

        <p className="mt-4 inline-flex items-center gap-2 text-xs text-muted-foreground">
          Listening for a challenger <WaitingDots />
        </p>
      </div>
    </div>
  )
}

export function JoinOverlay({
  hostName,
  name,
  onNameChange,
  onSubmit,
  busy,
  error,
  lockedName = null,
}: {
  hostName: string | null
  name: string
  onNameChange: (value: string) => void
  onSubmit: (event: FormEvent<HTMLFormElement>) => void
  busy: boolean
  error: string | null
  lockedName?: string | null
}) {
  return (
    <div className={OVERLAY_SHELL}>
      <form onSubmit={onSubmit} className="w-full max-w-[320px] text-center duration-300 animate-in zoom-in-95">
        <div className="mx-auto mb-4 flex size-12 items-center justify-center rounded-2xl border border-mark-o/30 bg-mark-o/10 text-mark-o">
          <UserPlus className="size-5" />
        </div>

        <h2 className="font-display text-xl font-semibold tracking-tight">
          Join {hostName ?? 'this'}&apos;s table
        </h2>
        <p className="mt-1 text-sm text-muted-foreground">
          You&apos;ll play O. The host opens the first round.
        </p>

        {lockedName ? (
          <div className="mt-4 rounded-xl border border-border bg-card/80 px-4 py-3 text-left">
            <p className="text-[10px] font-medium tracking-[0.22em] text-muted-foreground uppercase">
              Joining as
            </p>
            <p className="mt-0.5 truncate font-display text-base font-semibold">{lockedName}</p>
          </div>
        ) : (
          <div className="mt-4 text-left">
            <Label
              htmlFor="join-name"
              className="text-xs font-medium tracking-[0.18em] text-muted-foreground uppercase"
            >
              Your name
            </Label>
            <Input
              id="join-name"
              value={name}
              onChange={(event) => onNameChange(event.target.value)}
              maxLength={NAME_MAX_LENGTH}
              autoComplete="nickname"
              placeholder="e.g. Sam"
              className="mt-2 h-11 rounded-xl border-border bg-card/80 px-4 text-base"
            />
          </div>
        )}

        {error && (
          <p role="alert" className="mt-2 text-left text-sm text-destructive">
            {error}
          </p>
        )}

        <Button
          type="submit"
          disabled={busy}
          className="mt-4 h-11 w-full rounded-xl bg-mark-o font-semibold text-background hover:bg-mark-o/90"
        >
          {busy ? <Loader2 className="animate-spin" /> : null}
          Join table
        </Button>
      </form>
    </div>
  )
}

export function SeatLoadingOverlay() {
  return (
    <div className="pointer-events-none absolute inset-0 z-20 flex items-center justify-center rounded-[1.75rem] border border-border/80 bg-background/85 backdrop-blur-md">
      <div className="flex items-center gap-2 text-sm text-muted-foreground">
        <Loader2 className="size-4 animate-spin" /> Opening table
      </div>
    </div>
  )
}
