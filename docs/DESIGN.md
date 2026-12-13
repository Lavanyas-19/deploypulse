# DeployPulse Design

## Problem
Small DevOps teams deploy often but rarely measure how well they deliver. DeployPulse records deployments and automatically computes the four DORA metrics so a team can see its delivery performance.

## Data models

**User:** name, email (unique), password (hashed with bcrypt, never returned)

**Service:** owner (User), name (unique per owner), description, repoUrl

**Deployment:** owner, service, environment (development | staging | production), version, commitTime, deployedAt, status (success | failed | rolled_back), restoredAt, notes

Validation rules: deployedAt must not be before commitTime or in the future. restoredAt is only allowed for failed or rolled_back deployments and must be after deployedAt.

## DORA metrics (computed on the fly with MongoDB aggregation)
- **Deployment Frequency** = successful deployments / days in the selected range
- **Lead Time for Changes** = average of (deployedAt - commitTime) for successful deployments
- **Change Failure Rate** = (failed + rolled_back) / total deployments x 100
- **Time to Restore Service** = average of (restoredAt - deployedAt) for restored failures

## API
- POST /api/auth/register, POST /api/auth/login, GET /api/auth/me
- GET, POST /api/services; PUT, DELETE /api/services/:id
- GET, POST /api/deployments; GET, PUT, DELETE /api/deployments/:id; PATCH /api/deployments/:id/restore
- GET /api/metrics/summary, GET /api/metrics/trends
- GET /api/health

Response format: `{ success: true, data }` or `{ success: false, message, errors }`

## Architecture
Routes -> controllers -> services -> models. Middleware handles authentication, validation and errors. All queries are scoped to the logged-in user.

## Design decisions (after review)
- **Time:** Dates are stored as Mongoose `Date` (UTC). The API accepts and returns ISO 8601 timestamps; the UI displays local time.
- **Default range:** The last 30 days, with a user-selectable date range.
- **Default environment:** `production` for all DORA metrics, since DORA measures delivery to production. Users can switch the environment filter.
- **Definitions:** "Total deployments" means all deployments matching the current filters.
- **Empty data:** If there is nothing to compute, a metric returns `null` and the UI shows "N/A". Deployment frequency is `0` when there are no successful deployments. A failure rate is never shown as 0% when there are no deployments.
- **Validation:** Cross-field rules (`deployedAt` vs `commitTime`, `restoredAt` rules) use a Mongoose `pre('validate')` hook. Metric calculations also skip negative durations as a safeguard.
- **Data isolation:** Every query filters by `owner`. Accessing another user's record returns 404, not 403, so record existence isn't revealed.
- **Service names:** A unique compound index on `(owner, name)`.