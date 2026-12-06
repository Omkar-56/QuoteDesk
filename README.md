# QuoteDesk

[Open the live demo](https://quotedesk-packaging-workspace.closeddeer8.chatgpt.site) · [GitHub repository](https://github.com/Omkar-56/QuoteDesk)

A no-signup demo for custom packaging sales. Start in the buyer portal, request 500 printed mailer boxes, enter internal dimensions in millimetres and a delivery date, then submit. Open the new request in the sales dashboard, enter a USD total and follow-up date, save the quote, and mark it Won or Lost. The three sample companies in each workspace are fictional. Use fictional contact details when exploring.

## Run locally

Use Node 22.12+ and npm. From this directory:

```sh
npm ci
npm run build
npm start
```

Open http://localhost:4173. With no configuration the Express server runs PostgreSQL locally through PGlite and persists records in `.data/`. To run against a PostgreSQL server, set `DATABASE_URL` to its connection string before starting. The database must exist and the app role needs permission to create the two tables on first boot. Set `PORT` for a different port. Run the build again after frontend changes.

## Model and deployment

- **requests** stores a UUID, workspace identifier, company, contact email, style, quantity, internal dimensions, deadline, notes, creation timestamp and sample flag. The deadline is a calendar date, checked against the UTC date on submission.
- **quotes** has one row per request. Its primary key also references the request. Price is integer USD cents. A saved quote has a follow-up date and Quoted, Won or Lost status. A request without a quote displays as New. Follow-ups appear in the dashboard.
- The server hashes a random HTTP-only session cookie to scope queries. Quote creation and updates check request ownership in the same SQL statement that writes the quote. A user-supplied owner field has no authority.
- **Trade-off:** anonymous workspaces let recruiters try both roles immediately in one browser. Clearing the cookie or changing browsers starts a fresh workspace. This demo does not model shared staff accounts or send follow-up emails.
- React, Vite and Tailwind render the app. Express runs the PostgreSQL version. The Sites deployment packages the same frontend, API validation and ownership logic in a Worker with a D1 database, since Sites provides that managed SQL backend. See `server/api.js` and `drizzle/0000_requests.sql`.

## Verify

```sh
npm test
npx playwright install chromium
npm run build
npm run test:e2e
```

The API test uses an in-memory PostgreSQL engine, submits malformed requests and attempts to overwrite another workspace’s quote. Playwright starts an isolated Express server with a fresh database and exercises submission, quoting, follow-up, both outcomes and persistence after reload on desktop and mobile. To use an installed Edge browser set `BROWSER_CHANNEL=msedge`.

No supplier feedback has been collected.
