'use client'

import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
  type ReactNode,
} from 'react'
import { AuthDialog, type AuthMode } from '@/components/account/auth-dialog'

interface AuthDialogContextValue {
  openAuth: (mode?: AuthMode) => void
}

const AuthDialogContext = createContext<AuthDialogContextValue | null>(null)

export function useAuthDialog(): AuthDialogContextValue {
  const context = useContext(AuthDialogContext)
  if (!context) throw new Error('useAuthDialog must be used inside AuthProvider')
  return context
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [open, setOpen] = useState(false)
  const [mode, setMode] = useState<AuthMode>('signin')

  const openAuth = useCallback((next: AuthMode = 'signin') => {
    setMode(next)
    setOpen(true)
  }, [])

  const value = useMemo(() => ({ openAuth }), [openAuth])

  return (
    <AuthDialogContext.Provider value={value}>
      {children}
      <AuthDialog open={open} onOpenChange={setOpen} initialMode={mode} />
    </AuthDialogContext.Provider>
  )
}
