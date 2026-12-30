'use client'

import { useSyncExternalStore } from 'react'
import { Volume2, VolumeX } from 'lucide-react'
import { cn } from '@/lib/utils'
import { getSoundMuted, playClick, setSoundMuted, subscribeSoundMuted } from '@/lib/sound'

export function SoundToggle({ className }: { className?: string }) {
  const muted = useSyncExternalStore(subscribeSoundMuted, getSoundMuted, () => false)

  return (
    <button
      type="button"
      aria-pressed={muted}
      aria-label={muted ? 'Turn sound on' : 'Turn sound off'}
      title={muted ? 'Sound off' : 'Sound on'}
      onClick={() => {
        const next = !muted
        setSoundMuted(next)
        if (!next) playClick()
      }}
      className={cn(
        'inline-flex size-10 items-center justify-center rounded-full border border-border bg-card/70 text-muted-foreground transition-all duration-200 hover:border-foreground/25 hover:text-foreground active:scale-95',
        className,
      )}
    >
      {muted ? <VolumeX className="size-[18px]" /> : <Volume2 className="size-[18px]" />}
    </button>
  )
}
