# Two of Us

Marriage readiness, kundali match (Ashtakoot Guna Milan, out of 36) and an estimated marriage window for two people, in **English and नेपाली**. Node.js + Express + Postgres (Neon when deployed, embedded PGlite locally), vanilla-JS frontend, real ephemeris math via `astronomy-engine`.

## Quick start (Node 18+)
```bash
npm install
cp .env.example .env     # set SESSION_SECRET to a long random string
npm start                # http://localhost:3000
npm test                 # verifies chart, kundali and scoring maths
```

## How it is user-based
- Every person has an account (bcrypt password, httpOnly cookie session). Birth details are saved once to the profile and give the person their rashi.
- **Invite mode:** you answer 7 questions and get a 6-character code. Your partner signs up on their own phone, adds their birth details, joins with the code and answers separately. The report unlocks only when both are done.
- **Same-device mode:** one person answers for both and types the partner's birth details (good for trying it out).
- A match is visible only to its participants. The server computes the scores and returns only the combined results, never either person's raw answers.
- Either participant can delete a match (it disappears for both). Deleting an account removes the profile and every match the person is in.

## What is calculated (no AI)
Sidereal Moon sign and nakshatra, Ashtakoot Guna Milan (Vashya and Yoni use simplified scoring), Nadi / Bhakoot / Gana / Mangal dosha checks, a readiness score from the questionnaires, and an estimated marriage window = readiness delay + Jupiter transit (guru bala) from each person's Moon sign.

## Honest limits
Kundali matching and Jupiter timing are traditions; studies have not found that they predict how marriages turn out. The readiness weights are reasonable defaults, not validated numbers. Collect real outcomes (with consent) before claiming accuracy. Birthplace lookup uses the free Open-Meteo geocoder and needs server internet access. Nepali text should be reviewed by a native speaker.

## Production notes
Set `NODE_ENV=production` behind HTTPS and a strong `SESSION_SECRET` (the server refuses to start otherwise). Back up the `data/` folder.

## Deploy to Vercel
Set `SESSION_SECRET` (24+ characters) in the project and add the Neon integration from the Storage tab (it provides `DATABASE_URL`). Pushing to `master` deploys. Tables are created on the first request.

## Layout
`src/astro.js` calculations · `src/readiness.js` questionnaire scoring · `src/server.js` API and auth · `src/db.js` database · `public/` UI
