import { cn } from '@/lib/utils'

export function WaitingDots({ className }: { className?: string }) {
  return (
    <span className={cn('inline-flex items-end gap-1', className)} aria-hidden="true">
      {[0, 1, 2].map((index) => (
        <span
          key={index}
          className="waiting-dot inline-block size-1.5 rounded-full bg-current"
          style={{ animationDelay: `${index * 160}ms` }}
        />
      ))}
    </span>
  )
}
