# Folio Supply · Stationery support

A customer service portal for a fictional online shop selling notebooks, pens and paper goods. [Open the live site](https://quotedesk-packaging-workspace.closeddeer8.chatgpt.site). The repository and URL retain their original QuoteDesk names.

## Try the workflow

Create a customer account, then report a delivery problem, damaged item, return, payment issue or product question. Include an order reference if available. Each customer sees their own requests and conversation history after signing back in.

Staff use the same sign-in page. All agents see the shared queue, including tickets opened before they joined. Open tickets are sorted by oldest activity. Refresh the queue to load changes, open a ticket to read the latest conversation, and send a reply to move it to In progress. An agent can resolve the ticket with a final reply. Messages identify the individual who wrote them.

## How it works

React and Vite render the interface with Tailwind CSS. Express reads the signed-in account from an HTTP-only session cookie and checks its database role on every request. PostgreSQL stores accounts, expiring sessions, tickets and messages. Passwords use salted PBKDF2-SHA256. Signing out revokes the server-side session. Public signup always creates a customer. The live site forwards API requests to the same Express routes in a Supabase Edge Function.

**Scope.** The MVP tracks customer-entered order references. Order fulfillment, payment processing, email verification and password recovery are outside this version. The original anonymous demo records stay in their legacy tables.

## Run and test

Use Node 22.12+ and npm.

```sh
npm ci
npm run build
npm start
```

Open http://localhost:4173. For development, run `npm run server` and `npm run dev` in separate terminals. Local data persists in `.data/` with PGlite. For Supabase, copy `.env.example` to `.env` and set the server-only `DATABASE_URL` to your PostgreSQL connection string.

**Grant staff access.** Have the staff member create an account. In the trusted database console, confirm the username and account ID belong to that person before granting the role. Use their actual values in the following example:

```sql
UPDATE store_accounts SET role = 'agent'
WHERE id = 123 AND username = 'verified_staff_username'
RETURNING id, username, role;
```

```sh
npm test
npx playwright install chromium
npm run build
npm run test:e2e
```

The API test checks customer isolation, staff access across two customers, two-agent replies, logout and repeat login. Playwright uses a disposable database and separate browser sessions for a customer and two agents. Set `BROWSER_CHANNEL=msedge` to use installed Edge. For testing your own deployment, set `E2E_BASE_URL` plus `AGENT1_USERNAME`, `AGENT1_PASSWORD`, `AGENT2_USERNAME` and `AGENT2_PASSWORD` in the test environment. Browser tests create synthetic customer accounts and tickets.
