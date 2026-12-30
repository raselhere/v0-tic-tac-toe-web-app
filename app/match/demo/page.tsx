import type { Metadata } from 'next'
import { LocalMatchRoom } from '@/components/game/local-match-room'
import { parseAiDifficulty } from '@/lib/ai'

export const metadata: Metadata = {
  title: 'Casual match · Line Three',
  description: 'Play tic-tac-toe against the AI or pass and play offline on one device.',
}

export default async function DemoMatchPage({
  searchParams,
}: {
  searchParams: Promise<{ mode?: string; level?: string }>
}) {
  const params = await searchParams
  const mode = params.mode === 'offline' ? 'offline' : 'ai'
  const level = parseAiDifficulty(params.level)

  return <LocalMatchRoom mode={mode} level={level} />
}
