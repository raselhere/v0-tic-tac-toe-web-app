import type { Mark } from '@/lib/game'

const STORAGE_KEY = 'ttt:sound-muted'
const MASTER_VOLUME = 0.85

let audioContext: AudioContext | null = null
let masterGain: GainNode | null = null
let mutedCache: boolean | null = null
const listeners = new Set<() => void>()

function readMuted(): boolean {
  if (mutedCache !== null) return mutedCache
  if (typeof window === 'undefined') return false
  try {
    mutedCache = window.localStorage.getItem(STORAGE_KEY) === '1'
  } catch {
    mutedCache = false
  }
  return mutedCache
}

export function getSoundMuted(): boolean {
  return readMuted()
}

export function subscribeSoundMuted(listener: () => void): () => void {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}

export function setSoundMuted(next: boolean): void {
  mutedCache = next
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(STORAGE_KEY, next ? '1' : '0')
    } catch {
      // Ignore storage failures; the mute state still applies for this session.
    }
  }
  if (masterGain && audioContext) {
    masterGain.gain.setTargetAtTime(next ? 0 : MASTER_VOLUME, audioContext.currentTime, 0.02)
  }
  listeners.forEach((listener) => listener())
}

function getAudio(): AudioContext | null {
  if (typeof window === 'undefined') return null

  if (!audioContext) {
    const AudioCtor =
      window.AudioContext ??
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
    if (!AudioCtor) return null
    try {
      audioContext = new AudioCtor()
      masterGain = audioContext.createGain()
      masterGain.gain.value = readMuted() ? 0 : MASTER_VOLUME
      masterGain.connect(audioContext.destination)
    } catch {
      audioContext = null
      masterGain = null
      return null
    }
  }

  if (audioContext.state === 'suspended') {
    void audioContext.resume().catch(() => {})
  }
  return audioContext
}

function ready(): boolean {
  if (typeof window === 'undefined') return false
  if (readMuted()) return false
  return getAudio() !== null
}

interface ToneOptions {
  type?: OscillatorType
  duration?: number
  delay?: number
  gain?: number
  slideTo?: number
}

function tone(
  frequency: number,
  { type = 'sine', duration = 0.16, delay = 0, gain = 0.1, slideTo }: ToneOptions = {},
): void {
  const audio = getAudio()
  if (!audio || !masterGain) return

  const start = audio.currentTime + delay
  const oscillator = audio.createOscillator()
  const envelope = audio.createGain()

  oscillator.type = type
  oscillator.frequency.setValueAtTime(frequency, start)
  if (slideTo) {
    oscillator.frequency.exponentialRampToValueAtTime(Math.max(slideTo, 1), start + duration)
  }

  envelope.gain.setValueAtTime(0.0001, start)
  envelope.gain.exponentialRampToValueAtTime(Math.max(gain, 0.0002), start + 0.012)
  envelope.gain.exponentialRampToValueAtTime(0.0001, start + duration)

  oscillator.connect(envelope)
  envelope.connect(masterGain)
  oscillator.start(start)
  oscillator.stop(start + duration + 0.03)
}

export function playPlace(mark: Mark): void {
  if (!ready()) return
  if (mark === 'X') {
    tone(540, { type: 'triangle', duration: 0.11, gain: 0.16, slideTo: 880 })
    tone(1320, { type: 'sine', duration: 0.08, delay: 0.04, gain: 0.045 })
  } else {
    tone(430, { type: 'sine', duration: 0.16, gain: 0.2, slideTo: 330 })
    tone(215, { type: 'triangle', duration: 0.12, gain: 0.08 })
  }
}

export function playYourTurn(): void {
  if (!ready()) return
  tone(660, { type: 'sine', duration: 0.12, gain: 0.08 })
  tone(990, { type: 'sine', duration: 0.16, delay: 0.09, gain: 0.07 })
}

export function playOpponentJoined(): void {
  if (!ready()) return
  tone(523.25, { type: 'triangle', duration: 0.16, gain: 0.12 })
  tone(783.99, { type: 'triangle', duration: 0.24, delay: 0.1, gain: 0.12 })
  tone(1046.5, { type: 'sine', duration: 0.3, delay: 0.2, gain: 0.06 })
}

export function playWin(): void {
  if (!ready()) return
  const notes = [523.25, 659.25, 783.99, 1046.5]
  notes.forEach((note, index) => {
    tone(note, {
      type: 'triangle',
      duration: index === notes.length - 1 ? 0.5 : 0.18,
      delay: index * 0.09,
      gain: 0.13,
    })
  })
  tone(1567.98, { type: 'sine', duration: 0.5, delay: 0.3, gain: 0.05 })
}

export function playLose(): void {
  if (!ready()) return
  tone(392, { type: 'triangle', duration: 0.2, gain: 0.1 })
  tone(329.63, { type: 'triangle', duration: 0.2, delay: 0.14, gain: 0.09 })
  tone(261.63, { type: 'sine', duration: 0.34, delay: 0.28, gain: 0.09 })
}

export function playDraw(): void {
  if (!ready()) return
  tone(392, { type: 'sine', duration: 0.2, gain: 0.1 })
  tone(392, { type: 'triangle', duration: 0.26, delay: 0.18, gain: 0.08 })
}

export function playInvalid(): void {
  if (!ready()) return
  tone(150, { type: 'square', duration: 0.09, gain: 0.06, slideTo: 100 })
}

export function playClick(): void {
  if (!ready()) return
  tone(340, { type: 'sine', duration: 0.045, gain: 0.07 })
}

export function playPop(): void {
  if (!ready()) return
  tone(880, { type: 'sine', duration: 0.09, gain: 0.08, slideTo: 1320 })
}

export function playNotify(): void {
  if (!ready()) return
  tone(740, { type: 'sine', duration: 0.1, gain: 0.08 })
  tone(988, { type: 'sine', duration: 0.14, delay: 0.08, gain: 0.07 })
}
