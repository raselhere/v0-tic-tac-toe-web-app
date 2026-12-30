'use client'

import useSWR from 'swr'
import type { AccountProfile } from '@/lib/account'

export const ACCOUNT_KEY = 'account'

async function fetchAccount(): Promise<AccountProfile | null> {
  const res = await fetch('/api/auth/me', { cache: 'no-store' })
  if (!res.ok) return null
  const data = (await res.json()) as { profile?: AccountProfile | null }
  return data.profile ?? null
}

export function useAccount() {
  const { data, error, isLoading, mutate } = useSWR<AccountProfile | null>(ACCOUNT_KEY, fetchAccount, {
    revalidateOnFocus: true,
    dedupingInterval: 2000,
  })

  return { profile: data ?? null, isLoading, error, refresh: mutate }
}
