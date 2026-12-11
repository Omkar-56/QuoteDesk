# QuoteDesk

QuoteDesk tracks custom packaging requests from the first enquiry to a sales decision. [Try the demo](https://quotedesk-packaging-workspace.closeddeer8.chatgpt.site). Each browser gets its own workspace and a fictional sample buyer.

## A one-minute walkthrough

1. Open **Buyer portal**. Request 500 mailer boxes, enter the dimensions and delivery deadline, and use a fictional company and contact email.
2. Submit the form. Open the new row in **Sales dashboard**. Enter a total price in USD and a follow-up date, then save.
3. Change the status to **Won** or **Lost**. Reload and reopen the request to see the saved decision.

## How the app works

React renders two screens styled with Tailwind. Vite builds the frontend. Express validates input and runs parameterized PostgreSQL queries. Supabase hosts the demo database. The public site forwards `/api` requests to the same Express app running in a Supabase Edge Function. Locally it runs on Node.

| Route | What it does |
| --- | --- |
| GET /api/requests | Start or reopen a workspace and list its requests with any saved quotes. |
| POST /api/requests | Validate the buyer’s form and insert a request. |
| PUT /api/requests/:id/quote | Check the workspace and create or update the quote. |

**Data model.** A request holds the buyer, box specifications and deadline. A quote holds the total in integer cents, follow-up date and status. Its primary key is also a foreign key to the request. A left join keeps new requests visible before anyone quotes them. See [the schema](server/schema.sql) and [the three routes](server/api.js).

**Trade-off.** One private browser workspace lets a recruiter try both roles without signup. The server hashes an HTTP-only cookie to identify the workspace and checks it in the quote write. A team using multiple computers would need accounts and shared supplier membership. Follow-ups are dates in the inbox. No supplier feedback has been collected.

## Run locally

Use Node 22.12+ and npm.

```sh
npm ci
npm run build
npm start
```

Open http://localhost:4173. For frontend development, run `npm run server` and `npm run dev` in separate terminals. Vite prints its URL and forwards API calls to Express.

For a local demo, PostgreSQL runs through PGlite and persists in `.data/`. To use your own Supabase database, copy `.env.example` to `.env` and set the server-only `DATABASE_URL` to your project’s Session pooler connection string. Use a dedicated database and the table-owner role for setup. The server creates the tables at startup. [Supabase connection guide](https://supabase.com/docs/guides/database/connecting-to-postgres)

## Tests

```sh
npm test
npx playwright install chromium
npm run build
npm run test:e2e
```

The API test sends HTTP requests to Express, checks invalid input and verifies a second workspace cannot change the first workspace’s quote. Playwright submits 500 boxes, saves a quote and follow-up, and verifies Won on desktop and Lost on mobile after reload. Tests use isolated databases. Set `BROWSER_CHANNEL=msedge` to use installed Edge.
