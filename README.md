# Line Three

Line Three is a live tic-tac-toe game with ranked matchmaking, private rooms, and local play. Players can climb the ladder from Iron to Legend, challenge a friend with a six-character table code, or play against the AI and pass-and-play modes.

## Features

- Ranked Quick Play and a seasonal leaderboard
- Private multiplayer rooms with shareable table codes
- Live lobby updates for open tables
- Guest play and account-based player profiles
- AI and local pass-and-play casual modes
- Rank tiers, match results, and player records

## Tech stack

- Next.js 16 App Router, React 19, and TypeScript
- Tailwind CSS 4 and shadcn/ui components
- Supabase for authentication, realtime updates, and game data
- Vercel Analytics

## Getting started

### Requirements

- Node.js compatible with Next.js 16
- pnpm (the project uses pnpm 12)
- A Supabase project configured with the database schema and RPC functions used by the app

### Install and run

```bash
pnpm install
pnpm dev
```

Open [http://localhost:3000](http://localhost:3000) to play locally.

## Environment variables

Create a `.env.local` file in the project root and configure:

| Variable | Required for | Notes |
| --- | --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | Supabase client and server access | Supabase project URL |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Supabase client and server access | Public/anon key; access must be protected by your Supabase policies |
| `SUPABASE_SERVICE_ROLE_KEY` | Privileged server-side operations | Keep secret; never expose it to browser code |

The application expects the Supabase project to provide its game tables and RPC functions, including match creation/joining and ranked Quick Play operations. Configure appropriate database policies and function permissions in Supabase before using multiplayer features.

## Available scripts

```bash
pnpm dev      # Start the development server
pnpm lint     # Run ESLint
pnpm build    # Create a production build
pnpm start    # Serve the production build
```

## Main routes

- `/` — game lobby, quick play, casual modes, and private tables
- `/match/[code]` — multiplayer room
- `/match/demo` — local/demo match
- `/leaderboard` — ranked standings

## Project structure

- `app/` — App Router pages and API routes
- `components/` — lobby, game, account, leaderboard, and shared UI components
- `hooks/` — account and UI hooks
- `lib/` — game rules, player/rank utilities, Supabase clients, and helpers
- `public/` — app icons and static assets
