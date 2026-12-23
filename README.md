# Bureau of Temporal Immigration: 2035

A single-player browser deduction game. Question a traveller, work out which year they came from,
then bet on whether the memory they swear to is real, and say how sure you are. Design: [PLAN.md](PLAN.md).

## Run

    npm install
    npm run build
    npm start          # http://localhost:8787

For development, `npm run dev` serves http://localhost:5173 with live reload.

## Local mode and connected mode

With no configuration the game runs in **local mode**: seed data from `seed/`, player rounds saved in `.data/`,
local search, and rule-composed hints and verdicts (labelled as such on screen). To connect real services,
copy `.env.example` to `.env`:

| Setting | Effect |
|---|---|
| `MONGODB_URI` | Uses MongoDB Atlas. Run `npm run seed` once to load data and create indexes. |
| `ANTHROPIC_API_KEY` | Claude writes riddles, reconstructed testimony and verdicts, moderates notes, and digs for sources. |

MongoDB Atlas, Atlas Search and Claude are covered by tests against fakes only. They have not been run live.

## Check

    npm test
    npm run typecheck
    node scripts/check-sources.ts    # fetches every cited URL

## Layout

`shared/` types and scoring · `seed/` cited content · `server/` API, round engine, search, AI ·
`src/instruments/` brass dials and gauges · `src/screens/` one folder per screen
