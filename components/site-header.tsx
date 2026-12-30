'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { AccountMenu } from '@/components/account/account-menu'
import { MarkGlyph } from '@/components/game/mark-glyph'
import { SoundToggle } from '@/components/game/sound-toggle'
import { cn } from '@/lib/utils'

const NAV_LINKS = [
  { href: '/', label: 'Play', shortLabel: 'Play' },
  { href: '/leaderboard', label: 'Leaderboard', shortLabel: 'Ranks' },
]

export function SiteHeader({ className }: { className?: string }) {
  const pathname = usePathname()

  return (
    <header
      className={cn(
        'relative mx-auto flex w-full max-w-6xl items-center justify-between gap-3 px-5 py-5 md:px-8',
        className,
      )}
    >
      <Link
        href="/"
        aria-label="Line Three home"
        className="flex shrink-0 items-center gap-2.5 rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
      >
        <span className="flex size-9 items-center justify-center gap-0.5 rounded-xl border border-border bg-card/80">
          <MarkGlyph mark="X" className="size-3.5" />
          <MarkGlyph mark="O" className="size-3.5" />
        </span>
        <span className="hidden font-display text-[13px] font-semibold tracking-[0.22em] text-foreground uppercase sm:inline">
          Line Three
        </span>
      </Link>

      <nav
        aria-label="Primary"
        className="flex items-center gap-0.5 rounded-xl border border-border/70 bg-card/50 p-1"
      >
        {NAV_LINKS.map((link) => {
          const active = link.href === '/' ? pathname === '/' : pathname.startsWith(link.href)
          return (
            <Link
              key={link.href}
              href={link.href}
              aria-label={link.label}
              aria-current={active ? 'page' : undefined}
              className={cn(
                'rounded-lg px-3 py-1.5 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
                active
                  ? 'bg-secondary text-foreground'
                  : 'text-muted-foreground hover:text-foreground',
              )}
            >
              <span className="sm:hidden">{link.shortLabel}</span>
              <span className="hidden sm:inline">{link.label}</span>
            </Link>
          )
        })}
      </nav>

      <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
        <SoundToggle />
        <AccountMenu />
      </div>
    </header>
  )
}
