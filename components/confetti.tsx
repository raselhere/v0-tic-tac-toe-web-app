'use client'

import { useEffect, useState } from 'react'

interface ConfettiProps {
  isActive: boolean
}

const COLORS = ['#5eead4', '#99f6e4', '#fbbf24', '#fde68a', '#e2e8f0', '#34d399']
const PIECE_COUNT = 64

function seeded(index: number): number {
  const value = Math.sin(index * 999.91) * 10000
  return value - Math.floor(value)
}

export function Confetti({ isActive }: ConfettiProps) {
  const [burst, setBurst] = useState(0)

  useEffect(() => {
    if (isActive) {
      setBurst((current) => current + 1)
    }
  }, [isActive])

  if (!isActive) return null

  return (
    <div
      key={burst}
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-[60] overflow-hidden"
    >
      {Array.from({ length: PIECE_COUNT }, (_, index) => {
        const size = 6 + seeded(index * 2.9 + burst) * 8
        const isRound = index % 4 === 0
        const left = seeded(index * 3.1 + burst * 1.7) * 100
        const delay = seeded(index * 7.3 + burst) * 0.6
        const duration = 2.4 + seeded(index * 1.7 + burst) * 1.8
        const rotation = seeded(index * 5.3 + burst) * 360

        return (
          <span
            key={index}
            className="animate-confetti absolute -top-6 block"
            style={{
              left: `${left}%`,
              width: `${size}px`,
              height: `${isRound ? size : size * 1.8}px`,
              backgroundColor: COLORS[index % COLORS.length],
              borderRadius: isRound ? '9999px' : '2px',
              animationDelay: `${delay}s`,
              animationDuration: `${duration}s`,
              animationFillMode: 'backwards',
              transform: `rotate(${rotation}deg)`,
              opacity: 0.92,
            }}
          />
        )
      })}
    </div>
  )
}
