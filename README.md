# Inbit

A URL shortener with QR codes and click analytics, built with Next.js, Supabase and shadcn/ui.

- [Running the project on another computer](#running-the-project-on-another-computer)
- [Deploying to Vercel](#deploying-to-vercel)
- [Before opening it to everyone](#before-opening-it-to-everyone)
- [Google sign-in](#google-sign-in)
- [Features](#teams-pages-api-and-webhooks) and [how it works](#how-it-works)

## Running the project on another computer

### 1. Get the files

Copy the project folder, or clone it with git.

- You don't need to copy `node_modules` or `.next`.
- `.env.example` and `.gitignore` are hidden files. Make sure they come along.
- `.env.local` holds the secret key and is never committed to git. Create it
  again on the new computer (step 3) and don't share it with anyone.

### 2. Install Node

You need [Node.js](https://nodejs.org) 22 or newer. Then, in the project folder:

```bash
npm ci
```

### 3. Set up Supabase

**Using your existing Supabase project:** don't run anything on the database. The
tables are already there and your data stays. Only create the env file below.

**Using a new Supabase project:**

1. Create a project at [supabase.com](https://supabase.com).
2. In the **SQL Editor**, paste the whole of
   `supabase/migrations/0001_init.sql` and run it once. That one file contains
   the entire database.
3. For Google sign-in, follow [Google sign-in](#google-sign-in).

Create the env file:

```bash
cp .env.example .env.local
```

Fill in `.env.local` (Supabase → Project Settings → API Keys):

| Variable | Value |
|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | Project URL |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Publishable key |
| `SUPABASE_SECRET_KEY` | Secret key. Server only, never commit it |
| `NEXT_PUBLIC_APP_URL` | Address of the app. `http://localhost:3000` locally |

In Supabase → **Authentication → URL Configuration**, add
`http://localhost:3000/auth/callback` to the redirect URLs.

### 4. Run it locally

```bash
npm run dev
```

Open `http://localhost:3000` in your browser.

## Deploying to Vercel

### 1. Reset the secret key

In Supabase → Project Settings → API Keys, create a new secret key and delete the
old one. Use the new key in `.env.local` and on Vercel.

### 2. Send the code to Vercel

Choose one of these two ways.

**A) Through GitHub:** create an empty (private) repository on GitHub. Run these
commands in the project folder, using your repository's address. (If the folder
is already a git repository, skip the commands you have already done.)

```bash
git init -b main
```

```bash
git add .
```

```bash
git commit -m "Inbit"
```

```bash
git remote add origin https://github.com/<user>/<repo>.git
```

```bash
git push -u origin main
```

Then import the repository at [vercel.com](https://vercel.com) → **Add New →
Project**. Add the variables from step 3 before you click Deploy.

**B) With the Vercel CLI (no git):**

```bash
npx vercel link
```

Add the variables from step 3 under **Settings → Environment Variables** of the
project on the Vercel website, then run:

```bash
npx vercel --prod
```

### 3. Environment variables

- `NEXT_PUBLIC_SUPABASE_URL`
- `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`
- `SUPABASE_SECRET_KEY`
- `NEXT_PUBLIC_APP_URL`: the public address, for example
  `https://your-name.vercel.app`

Don't set `WEBHOOK_ALLOW_PRIVATE`.

- The build stops on purpose if a `NEXT_PUBLIC_` variable is missing, or if
  `NEXT_PUBLIC_APP_URL` points at `localhost` on Vercel.
- If the deployed address turns out to be different, change
  `NEXT_PUBLIC_APP_URL` and **deploy again**. Changing a `NEXT_PUBLIC_` variable
  needs a new build.
- QR codes contain this address. If you want a custom domain, set it up before
  printing any QR code.

### 4. Add the address in Supabase

Supabase → **Authentication → URL Configuration**:

- **Site URL:** your public address
- **Redirect URLs:** `<your address>/auth/callback`

### 5. Check that it works

1. Log in.
2. Create a link, open it, and check that Analytics counts the click.
3. Scan a QR code with your phone camera.

Country comes from Vercel or Cloudflare request headers and city from Vercel's.
Both show as "Unknown" elsewhere, including locally.

## Before opening it to everyone

- **Email:** Supabase's built-in email service is very limited. If the public
  will sign up with email, set up your own SMTP server in the Authentication
  settings. While email confirmation is on, new users must open the link in their
  email in the same browser they signed up with.
- **Google sign-in:** while the OAuth app in Google Cloud is in "Testing", only
  test users can sign in. Publish it.

## Google sign-in

Needed once for a new Supabase project. A project where Google sign-in already
works needs nothing.

1. In [Google Cloud Console](https://console.cloud.google.com/), open
   **Google Auth Platform**, set up the consent screen, then create an OAuth
   client of type **Web application**.
2. Add `https://<project-ref>.supabase.co/auth/v1/callback` as an authorised
   redirect URI.
3. In Supabase **Authentication → Sign In / Providers → Google**, turn the
   provider on and paste the client ID and client secret. They stay in Supabase;
   this app never needs them.

## Teams, pages, API and webhooks

- **Workspaces.** Everyone has a personal workspace and can create team
  workspaces. Roles: owner, admin (members, API keys, webhooks), editor (links,
  campaigns, QR codes, pages) and viewer (read only).
- **Invitations** are links you copy and share; no email is sent. They work only
  for the invited, confirmed email address and expire after 7 days.
- **Landing pages** are public at `/p/<address>`.
- **REST API** under `/api/v1`, with workspace API keys (stored hashed, 120
  requests a minute). The reference is on the Developers page.
- **Webhooks** are signed with HMAC-SHA256, sent once with a 5 second timeout,
  and never to private network addresses. To test against a local receiver, set
  `WEBHOOK_ALLOW_PRIVATE=1` (ignored in production).

## Scripts

| Command | Purpose |
|---|---|
| `npm run dev` | Development server |
| `npm run build` | Production build |
| `npm run lint` | Lint |
| `npm run typecheck` | Type check |

## How it works

- The secret key is used only where nobody is signed in: redirects, public
  pages, webhooks and the REST API.
- `src/app/[slug]/route.ts` looks up a short link with the secret key, returns a
  302 and records the click after the response is sent.
- Row level security limits users to their workspaces, according to their role.
- Slug rules, URL scheme and a limit of 120 new links per minute are enforced in
  the database.
- Every feature is free for every user. There are no plans or monthly quotas.
- The database schema is `supabase/migrations/0001_init.sql`. Put later changes
  in new numbered files next to it.
- Reserved back-halves are listed in both `src/lib/slug.ts` and the migration.
- IP addresses are not stored.
