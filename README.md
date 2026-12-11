# Postroom

A customer support ticket app built with React, Vite, Tailwind CSS, Express and PostgreSQL. [Open the live demo](https://quotedesk-packaging-workspace.closeddeer8.chatgpt.site). The existing repository and demo URL retain the QuoteDesk name.

## Try the workflow

1. In **Customer dashboard**, submit a subject, category and description. You can also explore two labeled sample tickets.
2. In **Agent dashboard**, open the ticket and send a reply. Its status changes from Open to In progress.
3. Send a final reply with **Resolve ticket with this reply** selected. Switch to the customer dashboard and open the resolved ticket to read the conversation. Reloading preserves it.

## How it works

React calls four Express endpoints to list tickets, create a ticket, read a conversation and post a reply. A private HTTP-only cookie identifies a browser workspace. Both dashboards operate in that workspace so a recruiter can try both roles without signup. For a shared team deployment, customer and agent accounts would need server-enforced roles.

**Data model.** The `tickets` table stores the workspace, description, category, status and timestamps. Each row in `ticket_messages` belongs to one ticket and records the author and reply. The API checks the workspace on every ticket access. Posting a reply and updating the status happen in one SQL statement, so a failed write cannot close a ticket without its final reply. [Routes](server/tickets.js) · [Schema](server/support.sql)

**Deployment.** The public demo serves the Vite build and forwards API calls to Express in a Supabase Edge Function. Supabase PostgreSQL stores the tickets. Locally the same routes run in Node.

## Run locally

Use Node 22.12 or newer. From the repository root:

```sh
npm ci
npm run build
npm start
```

Open http://localhost:4173. Local development defaults to embedded PostgreSQL in `.data/`. To use your Supabase database, copy `.env.example` to `.env` and set the server-only `DATABASE_URL` to your session pooler connection string. The server creates the tables on startup. For hot reload, run `npm run server` and `npm run dev` in separate terminals.

## Run the tests

```sh
npm test
npx playwright install chromium
npm run build
npm run test:e2e
```

The API test checks invalid input, private workspace boundaries and closed-ticket behavior. The browser tests exercise submission, agent replies, resolution and persistence on desktop and mobile. Tests use isolated local databases. Set `BROWSER_CHANNEL=msedge` to run with an installed Edge browser.
