# Folio Supply · Stationery support

A customer service portal for a fictional online shop selling notebooks, pens and paper goods. [Open the live site](https://quotedesk-packaging-workspace.closeddeer8.chatgpt.site). The repository and URL retain their original QuoteDesk names.

## Try the workflow

Create a customer account, then report a delivery problem, damaged item, return, payment issue or product question. Include an order reference if available. Each customer sees their own requests and conversation history after signing back in.

Staff use the same sign-in page. All agents see the shared queue, sorted by suggested priority and then oldest activity. Open an unassigned ticket and choose **Pick up ticket**. It moves to **In progress** and shows your name to the team. Only the assigned agent can send staff replies or resolve it. Other agents can read the conversation. Customers can still reply until resolution.

PostgreSQL checks that the ticket is unresolved and unassigned in the same update that sets its owner. If two agents try at once, one succeeds and the other sees the current assignment. Tickets created before this feature start unassigned.

## Agent triage

The API compares each ticket’s original subject and description with short, synthetic support examples using TF-IDF and cosine similarity. A matching example supplies a priority, issue label and suggested check. For example, a duplicate charge suggests High priority and a billing review. A weak or ambiguous match gets **Needs review**. The queue puts High first, then Review, Normal and Low, with oldest activity first within a priority. Resolved tickets appear last.

The [classifier](server/triage.js) runs on the server when agents read tickets, including existing requests. It requires no external model service. Suggestions use English examples and can miss negation or unfamiliar wording. They do not change ownership, send replies or resolve tickets. The tests check illustrative cases, not measured accuracy on real customer data.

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

The API test covers simultaneous pickups, customer isolation, owner-only staff replies and repeat login. Playwright verifies pickup, read-only access and resolution across separate browser sessions for a customer and two agents. Set `BROWSER_CHANNEL=msedge` to use installed Edge. For your own deployment, set `E2E_BASE_URL` plus `AGENT1_USERNAME`, `AGENT1_PASSWORD`, `AGENT2_USERNAME` and `AGENT2_PASSWORD` in the test environment. Browser tests create synthetic customer accounts and tickets.
