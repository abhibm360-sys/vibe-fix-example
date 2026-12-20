# Fixing an AI-built app: before and after

[![tests](https://github.com/abhibm360-sys/vibe-fix-example/actions/workflows/tests.yml/badge.svg)](https://github.com/abhibm360-sys/vibe-fix-example/actions/workflows/tests.yml)

A worked example of the "fix my AI-built app" service. **Slotly** is a small booking app of the kind AI app builders (Lovable, Bolt, Replit, Cursor) produce in minutes. It looks fine in a demo and breaks with real users.

The `before/` code was written for this example to show common mistakes in AI-generated code. It is not a client's project. `after/` is the fixed version.

| | before/ | after/ |
|---|---|---|
| Tests passed | **0 of 10** | **10 of 10** |
| Data loss under load | 20 bookings at once → 0 saved | 20 of 20 saved |
| Admin password | in the page's JavaScript | server-side only |
| Customer names | visible to everyone | admin only |

**[Read the fix report →](FIX-REPORT.md)**: what users saw, why it happened, what changed, and the test that proves it, for each of the 10 problems.

## Run it

Requires Node.js 20+.

```bash
npm install
ADMIN_KEY=choose-a-long-secret npm start    # fixed version on http://localhost:3000
npm run start:before                          # the original, for comparison
```

## Layout

```
before/            the app as first generated
after/
  server.js        routes
  src/store.js     safe, queued file storage
  src/validate.js  input checks
  src/dates.js     calendar-date formatting
  public/          the page (no secrets: everything here goes to every visitor)
test/app.test.js   the 10 tests, run against either version
FIX-REPORT.md      the plain-words report delivered with the fix
```

MIT licence.
