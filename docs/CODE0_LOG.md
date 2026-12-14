# Code0 Development Log

## Setup test
- Date/time: 13/12/2026, 12:30 PM
- What I asked Code0: Explain what files are in this repository and what each one is for.
- Problem: Code0 first showed an error because the Copilot CLI was not installed.
- How I fixed it: I read the AI Provider dropdown, switched the provider to OpenRouter, signed in and authorized it with a $0 credit limit, then started a new session.
- What Code0 produced: A summary of the repository's files, which at this stage are only `.gitignore` (Node template, tells Git which files to ignore) and `README.md` (the project description).
- What I verified myself: I compared the answer with the VS Code Explorer, which shows the same files, and confirmed the Copilot error was caused by the missing CLI, not by my project. I also set a $0 credit limit on the OpenRouter key so it cannot spend money.
- Outcome: Code0 now works with OpenRouter, and I can use it for the development tasks.


## Activity 1: Design review
- Date/time: 13/12/2026
- What I asked Code0: To review `docs/DESIGN.md` for sensible data models, correct DORA formulas and missing edge cases (division by zero, timezones, cross-user access), without changing any files.
- What it produced: A list of suggestions on timestamps, metric definitions, empty-data handling, ownership checks and field types.
- What I verified myself: I checked each suggestion against our stack. I rejected the "DB trigger" idea (not applicable to MongoDB; I used a Mongoose pre-validate hook instead), the unique-name-across-owners point (already handled by a compound index) and the "immutable history" note (irrelevant). I also corrected its advice to return 0 for empty metrics, because 0 would misleadingly look like top performance; I chose `null` and "N/A". It missed that DORA metrics should default to production deployments, so I added that.
- Outcome: `DESIGN.md` now has a "Design decisions" section with the accepted changes.


## Activity 2: Express server skeleton
- Date/time: 13/12/2026
- What I asked Code0: To create an Express backend skeleton (database config, ApiError, asyncHandler, notFound and error-handling middleware, health route, app.js, server.js) following docs/DESIGN.md, and to show me its plan first.
- What it produced: A written plan with 3 tasks. Its plan reviewer flagged a missing Context and Verification section, so I asked Code0 to patch the plan. I approved it, then ran the tasks. Code0 wrote the skeleton files before the OpenRouter free-tier limit (50 requests/day) stopped the turn after 25 requests.
- What I verified myself: I cancelled further requests instead of spending more of the limit, confirmed in the Explorer that the files existed, started the server with `npm run dev`, and tested GET /api/health (returns success: true) and an unknown route (returns a JSON 404). I also confirmed that `.env` is not tracked by Git.
- Outcome: A working backend skeleton connected to MongoDB Atlas. Known limitation: the free OpenRouter tier limits how much Code0 can do per day.
## Activity 3: Frontend code review (ServicesPage & API client)
Date/time: 14/12/2026
What I asked Code0: To review `client/src/pages/ServicesPage.jsx` and `client/src/api/client.js` for bugs, missing loading/error states, accessibility issues, and API validation error handling, without modifying any files.
What it produced: Five prioritized suggestions: (1) dedicated error banner for delete failures, (2) disabling/loading state on the Delete button, (3) `role="alert"` / `aria-live` on `.field-error` spans, (4) checking `res.ok` before parsing `res.json()` in `client.js`, and (5) adding `scope="col"` to `<th>` headers.
What I verified myself: I verified each suggestion against the codebase. I kept the accessibility suggestions (`role="alert"` on validation errors and `scope="col"` on table headers) as valid improvements. I rejected suggestion #4 because our Express error handler returns structured JSON (`{ success: false, message, errors }`) on HTTP 4xx/5xx responses—skipping `res.json()` when `!res.ok` would discard field-level validation messages.
Outcome: Documented the third Code0 review activity and verified how `client.js` handles structured backend validation errors.