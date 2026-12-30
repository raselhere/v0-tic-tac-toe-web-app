import { NextResponse } from 'next/server'
import {
  PROFILE_COLUMNS,
  accountEmail,
  validatePassword,
  validateUsername,
  type AccountProfile,
} from '@/lib/account'
import { createAdminClient } from '@/lib/supabase/admin'
import { createClient } from '@/lib/supabase/server'
import { checkRateLimit, clientKey } from '@/lib/rate-limit'

const GENERIC_ERROR = 'Something went wrong. Please try again.'
const TAKEN_ERROR = 'That username is already taken. Try another.'

export async function POST(request: Request) {
  const limit = checkRateLimit(clientKey(request, 'register'), 10, 60_000)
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

  const usernameError = validateUsername(rawUsername)
  if (usernameError) return NextResponse.json({ error: usernameError, field: 'username' }, { status: 400 })

  const passwordError = validatePassword(password)
  if (passwordError) return NextResponse.json({ error: passwordError, field: 'password' }, { status: 400 })

  const username = (rawUsername as string).trim()
  const email = accountEmail(username)
  const admin = createAdminClient()

  const { data: existing, error: lookupError } = await admin
    .from('profiles')
    .select('id')
    .ilike('username', username)
    .maybeSingle()

  if (lookupError) {
    console.error('register: username lookup failed', lookupError.message)
    return NextResponse.json({ error: GENERIC_ERROR }, { status: 500 })
  }
  if (existing) return NextResponse.json({ error: TAKEN_ERROR, field: 'username' }, { status: 409 })

  const { data: created, error: createError } = await admin.auth.admin.createUser({
    email,
    password: password as string,
    email_confirm: true,
    user_metadata: { username },
  })

  if (createError || !created.user) {
    const message = createError?.message ?? 'no user returned'
    console.error('register: createUser failed', message)
    if (/already|exists|registered/i.test(message)) {
      return NextResponse.json({ error: TAKEN_ERROR, field: 'username' }, { status: 409 })
    }
    return NextResponse.json({ error: GENERIC_ERROR }, { status: 500 })
  }

  const { error: profileError } = await admin.from('profiles').insert({ id: created.user.id, username })
  if (profileError) {
    console.error('register: profile insert failed', profileError.message)
    await admin.auth.admin.deleteUser(created.user.id)
    if (profileError.code === '23505') {
      return NextResponse.json({ error: TAKEN_ERROR, field: 'username' }, { status: 409 })
    }
    return NextResponse.json({ error: GENERIC_ERROR }, { status: 500 })
  }

  const supabase = await createClient()
  const { data: session, error: signInError } = await supabase.auth.signInWithPassword({
    email,
    password: password as string,
  })

  if (signInError || !session.user) {
    console.error('register: auto sign-in failed', signInError?.message ?? 'no session')
    return NextResponse.json(
      { error: 'Account created, but signing in failed. Try signing in.' },
      { status: 500 },
    )
  }

  const { data: profile } = await supabase
    .from('profiles')
    .select(PROFILE_COLUMNS)
    .eq('id', session.user.id)
    .single()

  return NextResponse.json({ profile: profile as AccountProfile })
}
