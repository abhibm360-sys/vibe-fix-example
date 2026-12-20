# Fix report: Slotly booking app

**What was wrong, in plain words, and how each fix is proven.** The same 10 tests run against both versions: `before/` fails all 10 and `after/` passes all 10.

| # | What users saw | Why it happened | What changed | Test |
|---|---|---|---|---|
| 1 | Bookings vanished when several people booked at once. In the test, 20 bookings at once left **0** saved. | Every request read the file, added its booking and wrote the file back without waiting, so writes overlapped and corrupted the file. | One write queue, and each write goes to a temp file that then replaces the real one in a single step. (`src/store.js`) | 1 |
| 2 | Deleting one booking could delete someone else's. | IDs were "number of bookings + 1", so after a delete two bookings shared an ID. | Random IDs (`crypto.randomUUID`). | 2 |
| 3 | Empty or nonsense bookings were saved, such as no name, 45 December or 10:15. | No checks on what was sent. | Name must be 1–60 characters, the date must be real, and times must be on the half hour. (`src/validate.js`) | 3 |
| 4 | Two people could book the same slot. | Nothing checked whether the slot was taken. | The slot check runs inside the write queue, so two people can't both get it. Second person gets "already booked". | 4 |
| 5 | Anyone could delete bookings. | The admin password `letmein123` was written in the server **and** in the page's JavaScript, which every visitor downloads. | The admin key now comes from the `ADMIN_KEY` environment variable, never reaches the browser, and is compared in constant time. | 5, 6 |
| 6 | Every visitor could see every customer's name. | The public list returned full booking records. | The public page gets only the taken slots. Full bookings are admin-only. | 7 |
| 7 | Visitors in the Americas saw the next booking a day early ("19 Dec" for a 20 Dec booking). | `new Date("2026-12-20")` means midnight UTC, which is still 19 Dec there. | Dates are treated as calendar dates and formatted as they are. (`src/dates.js`) | 8 |
| 8 | A blank screen when there were no bookings yet. | The code read `.name` of a booking that didn't exist and crashed. | Returns "no next booking" and the page says "No bookings yet." | 9 |
| 9 | A "name" could run code in other visitors' browsers. | Names were inserted into the page as HTML. | Names are inserted as plain text (`textContent`). | 10 |
| 10 | Error pages showed internal details. | No error handler. | One error handler logs the details on the server and shows a short message. | — |

## How to check it yourself

```bash
npm install
npm test               # after/  -> 10 passed
npm run test:before    # before/ -> 10 failed
```

Tests run with `TZ=America/Los_Angeles` so the time-zone bug shows up on any machine.
