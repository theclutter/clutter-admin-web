# theclutter: admin console

Admins use this to monitor and moderate the marketplace. It is built with Next.js 16, React 19, Tailwind 4 and Recharts, and only accounts with the `admin` role can sign in.

## Run

```bash
npm install
cp .env.example .env.local   # THECLUTTER_API_URL=http://localhost:4000/api/v1
npm run dev                  # http://localhost:3001
```

With the backend's `npm run dev:local`, sign in with the admin account it prints at startup.

## Sections

| Section | What you can do |
| --- | --- |
| Dashboard | See KPIs, pilot targets, trends (signups, new listings, enquiries), freshness health, breakdowns by category and area, and recent activity |
| Listings | Filter by state (`live`, `expiring`, `expired`, `reported`…), view the timeline, reports and contacts, and hide, remove or restore listings |
| Users | Search, view details, suspend, ban, reinstate, change role, sign out all of a user's devices |
| Reports | Work the queue and resolve: dismiss, hide or remove the listing, or suspend or ban the user |
| Catalogue | Add and edit categories and areas |
| Broadcast | Send a push or in-app notice to all users or to sellers |
| Audit log | See every admin action |
| System | Check health and configuration, and run the freshness sweep or cleanup now |

Sessions work like the customer website:
- HttpOnly cookies `tca_*` and a proxy limited to allow-listed routes.
- The API also checks the admin role on every request.
- Pages are marked `noindex`.
