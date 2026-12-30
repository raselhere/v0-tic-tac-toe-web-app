export interface PlayerIdentity {
  token: string
  name: string
}

const IDENTITY_KEY = 'ttt:identity'

function createSecretToken(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `${crypto.randomUUID().replace(/-/g, '')}${crypto.randomUUID().replace(/-/g, '')}`
  }
  const alphabet = 'abcdefghijklmnopqrstuvwxyz0123456789'
  let token = ''
  for (let i = 0; i < 48; i += 1) {
    token += alphabet[Math.floor(Math.random() * alphabet.length)]
  }
  return token
}

export function saveIdentity(identity: PlayerIdentity): void {
  if (typeof window === 'undefined') return
  try {
    window.localStorage.setItem(IDENTITY_KEY, JSON.stringify(identity))
  } catch {
    // Storage can be unavailable in private browsing; the in-memory identity still works.
  }
}

export function loadIdentity(): PlayerIdentity {
  if (typeof window === 'undefined') return { token: '', name: '' }

  try {
    const raw = window.localStorage.getItem(IDENTITY_KEY)
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<PlayerIdentity>
      if (typeof parsed.token === 'string' && parsed.token.length >= 16) {
        return { token: parsed.token, name: typeof parsed.name === 'string' ? parsed.name : '' }
      }
    }
  } catch {
    // Corrupt or blocked storage falls through to a fresh identity.
  }

  const identity: PlayerIdentity = { token: createSecretToken(), name: '' }
  saveIdentity(identity)
  return identity
}
