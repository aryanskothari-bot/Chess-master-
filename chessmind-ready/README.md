# ChessMind Academy

A GitHub-ready Next.js chess training application with three connected areas:

- **Match Arena:** legal chess, adaptive local opponent, move clocks, PGN, saving, promotion selection and server-side Gemini coaching.
- **Learning Academy:** progressive lessons from rules and opening principles through tactics, calculation, strategy and endgames.
- **Self Reflection:** combines saved match reviews and lesson scores into recurring patterns, skill scores and a Gemini-generated seven-day plan.

## Security first

The Gemini key is never stored in browser code and is never committed. Create `.env.local` locally or configure the same variables in Vercel.

```bash
cp .env.example .env.local
```

Then edit `.env.local`:

```env
GEMINI_API_KEY=your_new_restricted_key
GEMINI_MODEL=gemini-3.6-flash
```

Do not rename the key to `NEXT_PUBLIC_GEMINI_API_KEY`.

## Run locally

Requires Node.js 20.9 or newer.

```bash
npm install
npm run dev
```

Open `http://localhost:3000`.

Production check:

```bash
npm run typecheck
npm run build
npm start
```

## Push to GitHub

```bash
git init
git add .
git commit -m "Launch ChessMind Academy"
git branch -M main
git remote add origin https://github.com/YOUR_USERNAME/YOUR_REPOSITORY.git
git push -u origin main
```

## Deploy on Vercel

1. Import the GitHub repository into Vercel.
2. Add `GEMINI_API_KEY` and `GEMINI_MODEL` under Project Settings → Environment Variables.
3. Deploy.

## Data model

Player data is stored in the browser with `localStorage`. This makes the first version self-contained and login-free. For multi-device sync, replace `lib/storage.ts` with Supabase, Firebase or another database.

## Important production note

For a public site with many users, add authentication and durable rate limiting before allowing unrestricted Gemini requests. The current server-only key handling protects the key from the browser, but it does not prevent visitors from consuming your API quota through your own endpoints.
