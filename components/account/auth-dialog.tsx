'use client'

import { useEffect, useId, useState, type FormEvent } from 'react'
import { Eye, EyeOff, Loader2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { RankEmblem } from '@/components/rank/rank-emblem'
import { useAccount } from '@/hooks/use-account'
import {
  USERNAME_MAX_LENGTH,
  USERNAME_MIN_LENGTH,
  validatePassword,
  validateUsername,
  type AccountProfile,
} from '@/lib/account'
import { RANK_TIERS } from '@/lib/ranks'
import { playClick, playInvalid } from '@/lib/sound'

export type AuthMode = 'signin' | 'signup'

interface AuthDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  initialMode?: AuthMode
}

export function AuthDialog({ open, onOpenChange, initialMode = 'signin' }: AuthDialogProps) {
  const { refresh } = useAccount()
  const fieldPrefix = useId()

  const [mode, setMode] = useState<AuthMode>(initialMode)
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    if (!open) return
    setMode(initialMode)
    setError(null)
    setPassword('')
    setShowPassword(false)
    setBusy(false)
  }, [open, initialMode])

  const usernameId = `${fieldPrefix}-username`
  const passwordId = `${fieldPrefix}-password`
  const isSignUp = mode === 'signup'

  const switchMode = (next: string) => {
    setMode(next === 'signup' ? 'signup' : 'signin')
    setError(null)
    playClick()
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (busy) return

    const trimmed = username.trim()
    setError(null)

    if (isSignUp) {
      const usernameError = validateUsername(trimmed)
      if (usernameError) {
        setError(usernameError)
        playInvalid()
        return
      }
      const passwordError = validatePassword(password)
      if (passwordError) {
        setError(passwordError)
        playInvalid()
        return
      }
    } else if (!trimmed || !password) {
      setError('Enter your username and password.')
      playInvalid()
      return
    }

    setBusy(true)
    playClick()

    try {
      const response = await fetch(`/api/auth/${isSignUp ? 'register' : 'login'}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username: trimmed, password }),
      })
      const payload = (await response.json().catch(() => null)) as
        | { profile?: AccountProfile; error?: string }
        | null

      if (!response.ok || !payload?.profile) {
        setError(payload?.error ?? 'Something went wrong. Please try again.')
        setBusy(false)
        playInvalid()
        return
      }

      await refresh(payload.profile, { revalidate: false })
      setPassword('')
      setBusy(false)
      onOpenChange(false)
    } catch {
      setError("We couldn't reach the server. Check your connection and try again.")
      setBusy(false)
      playInvalid()
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="gap-0 rounded-3xl border-border bg-card p-5 sm:max-w-md sm:p-6">
        <DialogHeader className="gap-1.5 text-left">
          <DialogTitle className="font-display text-2xl font-bold tracking-tight">
            {isSignUp ? 'Create your account' : 'Welcome back'}
          </DialogTitle>
          <DialogDescription className="text-sm leading-relaxed text-muted-foreground">
            {isSignUp
              ? 'Pick a permanent username and a password. Every account starts in Iron at 0 points.'
              : 'Sign in to climb the ranks and jump straight into Quick Play.'}
          </DialogDescription>
        </DialogHeader>

        <Tabs value={mode} onValueChange={switchMode} className="mt-5">
          <TabsList className="grid h-11 w-full grid-cols-2 rounded-xl border border-border bg-background/60 p-1">
            <TabsTrigger
              value="signin"
              className="h-full rounded-lg text-sm font-medium data-[state=active]:bg-secondary"
            >
              Sign in
            </TabsTrigger>
            <TabsTrigger
              value="signup"
              className="h-full rounded-lg text-sm font-medium data-[state=active]:bg-secondary"
            >
              Create account
            </TabsTrigger>
          </TabsList>
        </Tabs>

        <form onSubmit={handleSubmit} className="mt-5 flex flex-col gap-4" noValidate>
          <div>
            <Label
              htmlFor={usernameId}
              className="text-xs font-medium tracking-[0.18em] text-muted-foreground uppercase"
            >
              Username
            </Label>
            <Input
              id={usernameId}
              value={username}
              onChange={(event) => setUsername(event.target.value)}
              maxLength={USERNAME_MAX_LENGTH}
              autoCapitalize="none"
              autoComplete="username"
              spellCheck={false}
              placeholder={isSignUp ? 'e.g. ForkMaster' : 'Your username'}
              className="mt-2 h-12 rounded-xl border-border bg-background/60 px-4 text-base"
            />
            {isSignUp && (
              <p className="mt-1.5 text-xs leading-relaxed text-muted-foreground">
                {USERNAME_MIN_LENGTH}–{USERNAME_MAX_LENGTH} characters: letters, numbers, underscores.
                This becomes your public leaderboard name.
              </p>
            )}
          </div>

          <div>
            <Label
              htmlFor={passwordId}
              className="text-xs font-medium tracking-[0.18em] text-muted-foreground uppercase"
            >
              Password
            </Label>
            <div className="relative mt-2">
              <Input
                id={passwordId}
                type={showPassword ? 'text' : 'password'}
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                autoComplete={isSignUp ? 'new-password' : 'current-password'}
                placeholder={isSignUp ? 'At least 8 characters' : 'Your password'}
                className="h-12 rounded-xl border-border bg-background/60 px-4 pr-12 text-base"
              />
              <button
                type="button"
                onClick={() => setShowPassword((visible) => !visible)}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
                className="absolute inset-y-0 right-0 flex w-12 items-center justify-center rounded-r-xl text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                {showPassword ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
              </button>
            </div>
          </div>

          {error && (
            <p
              role="alert"
              className="rounded-xl border border-destructive/40 bg-destructive/10 px-3.5 py-2.5 text-sm leading-relaxed text-destructive"
            >
              {error}
            </p>
          )}

          <Button
            type="submit"
            disabled={busy}
            className="mt-1 h-12 w-full rounded-xl text-base font-semibold"
          >
            {busy ? <Loader2 className="animate-spin" /> : null}
            {isSignUp ? 'Create account' : 'Sign in'}
          </Button>
        </form>

        {isSignUp && (
          <div className="mt-5 border-t border-border pt-4">
            <p className="text-[11px] tracking-[0.2em] text-muted-foreground uppercase">
              The ladder
            </p>
            <ul className="mt-2.5 flex items-center justify-between gap-1">
              {RANK_TIERS.map((tier) => (
                <li key={tier.key} className="flex flex-col items-center">
                  <RankEmblem tier={tier.key} size={22} />
                  <span className="sr-only">
                    {tier.name}: {tier.minPoints} points or more
                  </span>
                </li>
              ))}
            </ul>
          </div>
        )}
      </DialogContent>
    </Dialog>
  )
}
