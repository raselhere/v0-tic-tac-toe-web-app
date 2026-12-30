'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { Bot, Smartphone } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { AI_LEVELS, type AiDifficulty } from '@/lib/ai'
import { playClick } from '@/lib/sound'
import { cn } from '@/lib/utils'

export function CasualModes() {
  const router = useRouter()
  const [level, setLevel] = useState<AiDifficulty>('medium')
  const active = AI_LEVELS.find((item) => item.key === level) ?? AI_LEVELS[1]

  return (
    <div className="grid gap-4 sm:grid-cols-2">
      <article className="flex flex-col rounded-2xl border border-border bg-card/70 p-5">
        <div className="flex items-center gap-3">
          <span className="flex size-10 items-center justify-center rounded-xl border border-border bg-background/60 text-muted-foreground">
            <Bot className="size-5" />
          </span>
          <div>
            <h3 className="font-display text-lg leading-tight font-semibold">Versus AI</h3>
            <p className="text-xs text-muted-foreground">Practice · no points on the line</p>
          </div>
        </div>

        <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
          Solitaire with a rival. Pick how sharp the opponent should be.
        </p>

        <div
          role="radiogroup"
          aria-label="AI difficulty"
          className="mt-4 grid grid-cols-3 gap-1.5 rounded-xl border border-border bg-background/50 p-1"
        >
          {AI_LEVELS.map((option) => (
            <button
              key={option.key}
              type="button"
              role="radio"
              aria-checked={level === option.key}
              onClick={() => {
                setLevel(option.key)
                playClick()
              }}
              className={cn(
                'rounded-lg px-2 py-2 text-sm font-medium transition-colors focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none',
                level === option.key
                  ? 'bg-secondary text-foreground'
                  : 'text-muted-foreground hover:text-foreground',
              )}
            >
              {option.name}
            </button>
          ))}
        </div>

        <p className="mt-2 min-h-10 text-xs leading-relaxed text-muted-foreground">{active.blurb}</p>

        <Button
          type="button"
          variant="outline"
          onClick={() => {
            playClick()
            router.push(`/match/demo?mode=ai&level=${level}`)
          }}
          className="mt-auto h-11 w-full rounded-xl border-border bg-background/50 font-semibold hover:bg-secondary/60"
        >
          Play {active.name}
        </Button>
      </article>

      <article className="flex flex-col rounded-2xl border border-border bg-card/70 p-5">
        <div className="flex items-center gap-3">
          <span className="flex size-10 items-center justify-center rounded-xl border border-border bg-background/60 text-muted-foreground">
            <Smartphone className="size-5" />
          </span>
          <div>
            <h3 className="font-display text-lg leading-tight font-semibold">Pass &amp; play</h3>
            <p className="text-xs text-muted-foreground">Offline · two players, one device</p>
          </div>
        </div>

        <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
          Share the phone or sit at the same screen. Take turns placing X and O — no connection,
          no account, no queue.
        </p>

        <div className="mt-4 flex items-center gap-2 rounded-xl border border-border bg-background/50 px-3.5 py-3 font-mono text-xs text-muted-foreground">
          <span className="text-mark-x">X</span>
          <span className="h-px flex-1 bg-border" />
          <span>Same board</span>
          <span className="h-px flex-1 bg-border" />
          <span className="text-mark-o">O</span>
        </div>

        <Button
          type="button"
          variant="outline"
          onClick={() => {
            playClick()
            router.push('/match/demo?mode=offline')
          }}
          className="mt-4 h-11 w-full rounded-xl border-border bg-background/50 font-semibold hover:bg-secondary/60"
        >
          Start offline match
        </Button>
      </article>
    </div>
  )
}
