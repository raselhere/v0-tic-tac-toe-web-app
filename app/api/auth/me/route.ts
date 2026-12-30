import { NextResponse } from 'next/server'
import { PROFILE_COLUMNS, type AccountProfile } from '@/lib/account'
import { createClient } from '@/lib/supabase/server'

const NO_STORE = { 'Cache-Control': 'no-store' }

export async function GET() {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) return NextResponse.json({ profile: null }, { headers: NO_STORE })

  const { data: profile, error } = await supabase
    .from('profiles')
    .select(PROFILE_COLUMNS)
    .eq('id', user.id)
    .maybeSingle()

  if (error) {
    console.error('me: profile lookup failed', error.message)
    return NextResponse.json({ profile: null }, { headers: NO_STORE })
  }

  return NextResponse.json({ profile: (profile as AccountProfile | null) ?? null }, { headers: NO_STORE })
}
