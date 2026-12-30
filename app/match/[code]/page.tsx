import type { Metadata } from 'next'
import { MatchRoom } from '@/components/game/match-room'

export const metadata: Metadata = {
  title: 'Live table · Tic-Tac-Toe',
  description: 'A live tic-tac-toe table. Join with the room code and trade moves in real time.',
}

export default async function MatchPage({ params }: { params: Promise<{ code: string }> }) {
  const { code } = await params
  const normalizedCode = decodeURIComponent(code).toUpperCase()

  return <MatchRoom code={normalizedCode} />
}
