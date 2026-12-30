import type { Metadata } from 'next'
import { SiteHeader } from '@/components/site-header'
import { LeaderboardTable } from '@/components/leaderboard/leaderboard-table'
import { RankLadder } from '@/components/leaderboard/rank-ladder'

export const metadata: Metadata = {
  title: 'Leaderboard · Line Three',
  description:
    'The ranked tic-tac-toe ladder. See who leads each tier from Iron all the way to Legend.',
}

export default function LeaderboardPage() {
  return (
    <main className="relative min-h-svh overflow-hidden bg-background text-foreground">
      <div aria-hidden="true" className="bg-dot-grid pointer-events-none absolute inset-0 opacity-60" />

      <div className="relative">
        <SiteHeader />

        <div className="mx-auto w-full max-w-6xl px-5 pb-16 sm:pt-4 md:px-8">
          <section className="pt-4 sm:pt-8">
            <p className="inline-flex items-center gap-2 font-mono text-[11px] tracking-[0.3em] text-muted-foreground uppercase">
              <span className="size-1.5 rounded-full bg-primary" />
              Seasonal ladder
            </p>
            <h1 className="mt-3 font-display text-4xl leading-none font-bold tracking-tight sm:text-6xl">
              The climb.
            </h1>
            <p className="mt-3 max-w-2xl text-base leading-relaxed text-muted-foreground text-pretty">
              Every ranked Quick Play round moves points. The board refreshes the moment a result
              lands.
            </p>
          </section>

          <div className="mt-8 grid gap-6 lg:grid-cols-[minmax(0,1fr)_330px] lg:items-start lg:gap-8">
            <LeaderboardTable />
            <RankLadder />
          </div>
        </div>
      </div>
    </main>
  )
}
