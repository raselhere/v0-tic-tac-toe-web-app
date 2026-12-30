import { cn } from '@/lib/utils'
import type { Cell, Mark } from '@/lib/game'
import { MarkGlyph } from '@/components/game/mark-glyph'

interface BoardProps {
  board: Cell[]
  winningLine: number[] | null
  winner: Mark | null
  myMark: Mark | null
  interactive: boolean
  pendingCell: number | null
  onCellClick: (index: number) => void
}

const ROW_LABELS = ['top', 'middle', 'bottom']
const COL_LABELS = ['left', 'center', 'right']

export function Board({
  board,
  winningLine,
  winner,
  myMark,
  interactive,
  pendingCell,
  onCellClick,
}: BoardProps) {
  return (
    <div className="relative">
      <div
        role="group"
        aria-label="Tic-tac-toe board"
        className="grid aspect-square w-full grid-cols-3 overflow-hidden rounded-[1.75rem] border border-border bg-card/70 shadow-2xl shadow-black/40"
      >
        {board.map((cell, index) => {
          const row = Math.floor(index / 3)
          const col = index % 3
          const isWinning = winningLine?.includes(index) ?? false
          const canPlace = interactive && !cell && pendingCell === null

          return (
            <button
              key={index}
              type="button"
              onClick={() => onCellClick(index)}
              disabled={!canPlace}
              aria-label={`${ROW_LABELS[row]} ${COL_LABELS[col]} square${cell ? `, ${cell}` : ', empty'}`}
              className={cn(
                'group relative flex items-center justify-center bg-transparent transition-colors duration-200',
                'focus-visible:z-10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring',
                col < 2 && 'border-r border-border',
                row < 2 && 'border-b border-border',
                isWinning && (winner === 'X' ? 'bg-mark-x/10' : 'bg-mark-o/10'),
                canPlace && 'cursor-pointer hover:bg-secondary/50 active:bg-secondary',
              )}
            >
              {cell ? (
                <MarkGlyph mark={cell} animate className="h-[58%] w-[58%]" />
              ) : canPlace && myMark ? (
                <span className="pointer-events-none flex h-full w-full items-center justify-center opacity-0 transition-opacity duration-150 group-hover:opacity-100">
                  <MarkGlyph mark={myMark} className="h-[52%] w-[52%] opacity-20" />
                </span>
              ) : null}
              {pendingCell === index && (
                <span
                  className={cn(
                    'absolute inset-0 animate-pulse',
                    myMark === 'X' ? 'bg-mark-x/10' : 'bg-mark-o/10',
                  )}
                />
              )}
            </button>
          )
        })}
      </div>

      {winningLine && winningLine.length === 3 && winner && (
        <WinningLine line={winningLine} winner={winner} />
      )}
    </div>
  )
}

function WinningLine({ line, winner }: { line: number[]; winner: Mark }) {
  const [first, , last] = line
  const startX = (first % 3) * 100 + 50
  const startY = Math.floor(first / 3) * 100 + 50
  const endX = (last % 3) * 100 + 50
  const endY = Math.floor(last / 3) * 100 + 50

  const dx = endX - startX
  const dy = endY - startY
  const length = Math.hypot(dx, dy) || 1
  const overflow = 36

  const x1 = startX - (dx / length) * overflow
  const y1 = startY - (dy / length) * overflow
  const x2 = endX + (dx / length) * overflow
  const y2 = endY + (dy / length) * overflow
  const color = winner === 'X' ? 'var(--mark-x)' : 'var(--mark-o)'

  return (
    <svg
      viewBox="0 0 300 300"
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 h-full w-full"
    >
      <line
        x1={x1}
        y1={y1}
        x2={x2}
        y2={y2}
        stroke={color}
        strokeWidth={7}
        strokeLinecap="round"
        pathLength={1}
        className={winner === 'X' ? 'winning-stroke-x' : 'winning-stroke-o'}
      />
    </svg>
  )
}
