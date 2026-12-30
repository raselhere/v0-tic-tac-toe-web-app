import { NextResponse } from 'next/server'
import { PROFILE_COLUMNS, accountEmail, validatePassword, validateUsername } from '@/lib/account'
import { createClient } from '@/lib/supabase/server'
import { checkRateLimit, clientKey } from '@/lib/rate-limit'

const INVALID_CREDENTIALS = 'Incorrect username or password.'

export async function POST(request: Request) {
  const limit = checkRateLimit(clientKey(request, 'login'), 15, 60_000)
  if (!limit.ok) {
    return NextResponse.json(
      { error: 'Too many attempts. Please wait a moment and try again.' },
      { status: 429, headers: { 'Retry-After': String(limit.retryAfterSeconds) } },
    )
  }

  let body: unknown
  try {
    body = await request.json()
  } catch {
    return NextResponse.json({ error: 'Invalid request.' }, { status: 400 })
  }

  const { username: rawUsername, password } = (body ?? {}) as { username?: unknown; password?: unknown }

  if (validateUsername(rawUsername) || validatePassword(password)) {
    return NextResponse.json({ error: INVALID_CREDENTIALS }, { status: 401 })
  }

  const supabase = await createClient()
  const { data, error } = await supabase.auth.signInWithPassword({
    email: accountEmail((rawUsername as string).trim()),
    password: password as string,
  })

  if (error || !data.user) {
    if (error?.status === 429) {
      return NextResponse.json(
        { error: 'Too many attempts. Please wait a moment and try again.' },
        { status: 429 },
      )
    }
    console.error('login: signInWithPassword failed', error?.code ?? error?.message ?? 'no user')
    return NextResponse.json({ error: INVALID_CREDENTIALS }, { status: 401 })
  }

  const { data: profile, error: profileError } = await supabase
    .from('profiles')
    .select(PROFILE_COLUMNS)
    .eq('id', data.user.id)
    .maybeSingle()

  if (profileError || !profile) {
    console.error('login: profile lookup failed', profileError?.message ?? 'missing profile')
    await supabase.auth.signOut()
    return NextResponse.json({ error: INVALID_CREDENTIALS }, { status: 401 })
  }

  return NextResponse.json({ profile })
}
