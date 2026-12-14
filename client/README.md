# DeployPulse — DORA Metrics & Deployment Tracker

> **Frigga Cloud Labs — Software Developer Intern Practical Challenge (MERN Stack)**  
> A full-stack DevOps analytics application that tracks service deployments and computes real-time **DORA (DevOps Research and Assessment)** engineering metrics using MongoDB aggregation pipelines.

---

## 1. Overview & Problem Solved

Small DevOps teams deploy code frequently, yet release timestamps and outage recovery logs are often scattered across chats and spreadsheets.

**DeployPulse** centralizes deployment tracking across environments (`development`, `staging`, `production`) and dynamically computes all four industry-standard DORA metrics, assigning **Elite / High / Medium / Low** performance tiers so teams can measure delivery speed and stability at a glance.

---

## 2. Core Features

- **JWT Authentication & Data Isolation:** Register/login with `bcryptjs` password hashing and JWT tokens. Every query is strictly scoped to `owner`; accessing another user's record returns `404` so resource existence is never leaked.

- **Service Catalog (CRUD):** Create, edit, and delete microservices. Deleting a service cascade-deletes its associated deployments to prevent orphaned records.

- **Deployment & Recovery Lifecycle:** Log deployments with semantic versions/SHAs, commit times, and deployment times. Enforces chronological rules via Mongoose `pre('validate')` hooks (`deployedAt >= commitTime` with 5-minute clock-skew tolerance; `restoredAt > deployedAt` only for `failed`/`rolled_back` deployments). Includes one-click **Mark Restored** recovery tracking, multi-criteria filtering, and pagination.

- **Interactive DORA Dashboard:** Live KPI cards with performance badges, an **Overall Performance** tier (determined by the weakest active metric), environment/service/date-range filters, and **Recharts** trend visualizations.

- **Deterministic Demo Seeder:** `npm run seed` populates 90 days of realistic deployment history across three service profiles (`checkout-api`, `billing-service`, `legacy-admin`).

---

## 3. Application Screenshots

| Screen | Preview |
| :--- | :--- |
| **1. Login** | ![Login Screen](docs/screenshots/01-login.png) |
| **2. DORA Dashboard KPIs** | ![Dashboard Overview](docs/screenshots/02-dashboard.png) |
| **3. Delivery Trend Charts** | ![Dashboard Trend Charts](docs/screenshots/03-dashboard-charts.png) |
| **4. Service Drill-Down** | ![Weak Service View](docs/screenshots/04-dashboard-legacy.png) |
| **5. Deployments & Recovery** | ![Deployments Table](docs/screenshots/05-deployments.png) |
| **6. Field Validation** | ![Validation Handling](docs/screenshots/06-validation.png) |
| **7. Services Management** | ![Services Management](docs/screenshots/07-services.png) |

---

## 4. Tech Stack & Architecture

- **Frontend:** React 19, Vite, React Router v7, Recharts, Vanilla CSS
- **Backend:** Node.js, Express 5, Mongoose, JWT, `bcryptjs`, `express-validator`, `helmet`, `cors`, `morgan`, `express-rate-limit`
- **Database:** MongoDB Atlas (Compound indexes on `{ owner, service, deployedAt }` and `{ owner, environment, status }`)
- **AI Tool:** Code0 VS Code Extension (`frigga.code0`)

### System Architecture

```text
React (Vite :5173) ──[/api proxy]──► Express 5 (:5000) ──[Mongoose]──► MongoDB Atlas
AuthContext + Pages                 Routes → Controllers → Services → Models
```

### Project Structure

```text
deploypulse/
│
├── client/
│   └── src/
│       ├── api/
│       ├── components/
│       ├── context/
│       ├── pages/
│       ├── utils/
│       └── App.jsx
│
├── server/
│   ├── src/
│   │   ├── config/
│   │   ├── controllers/
│   │   ├── middleware/
│   │   ├── models/
│   │   ├── routes/
│   │   ├── services/
│   │   ├── utils/
│   │   └── validators/
│   │
│   └── scripts/
│       ├── seed.js
│       ├── smoke-auth.js
│       ├── smoke-services.js
│       ├── smoke-deployments.js
│       └── smoke-metrics.js
│
└── docs/
    ├── DESIGN.md
    ├── CODE0_LOG.md
    └── screenshots/
```

---

## 5. DORA Metrics & API Reference

### Formulas & Benchmarks

**Implementation:** `server/src/services/doraLevels.js`

Metrics are computed dynamically using MongoDB aggregation pipelines. Empty metrics return `null` (N/A) rather than `0` so zero data is never misclassified as Elite.

Thresholds follow the 2023 Accelerate State of DevOps benchmarks.

| Metric | Formula | Elite | High | Medium | Low |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **Deployment Frequency** | Successful deployments / Days in range | ≥ 1/day | ≥ 1/week | ≥ 1/month | < 1/month |
| **Lead Time for Changes** | Average(`deployedAt - commitTime`) | < 24h | < 7d | < 30d | ≥ 30d |
| **Change Failure Rate** | (Failed + Rolled Back) / Total × 100 | ≤ 5% | ≤ 10% | ≤ 15% | > 15% |
| **Time to Restore Service** | Average(`restoredAt - deployedAt`) | < 1h | < 24h | < 7d | ≥ 7d |

### REST API Endpoints

All responses use a standard JSON structure:

**Success:**

```json
{
  "success": true,
  "data": {}
}
```

**Error:**

```json
{
  "success": false,
  "message": "Error message",
  "errors": []
}
```

**Health & Authentication**

| Method | Endpoint | Description |
| :--- | :--- | :--- |
| GET | `/api/health` | Server health check |
| POST | `/api/auth/register` | Register a new user |
| POST | `/api/auth/login` | Authenticate and receive JWT |
| GET | `/api/auth/me` | Get authenticated user profile |

**Services**

| Method | Endpoint | Description |
| :--- | :--- | :--- |
| GET | `/api/services` | List services |
| POST | `/api/services` | Create service |
| PUT | `/api/services/:id` | Update service |
| DELETE | `/api/services/:id` | Delete service |

**Deployments**

| Method | Endpoint | Description |
| :--- | :--- | :--- |
| GET | `/api/deployments` | List deployments with filters |
| POST | `/api/deployments` | Create deployment |
| GET | `/api/deployments/:id` | Get deployment details |
| PUT | `/api/deployments/:id` | Update deployment |
| PATCH | `/api/deployments/:id/restore` | Record restoration |
| DELETE | `/api/deployments/:id` | Delete deployment |

**DORA Metrics**

| Method | Endpoint | Description |
| :--- | :--- | :--- |
| GET | `/api/metrics/summary` | Calculate DORA metrics |
| GET | `/api/metrics/trends` | Retrieve metric trends |

---

## 6. Setup, Run & Testing

### Installation

**Step 1: Clone the repository**

```bash
git clone https://github.com/Lavanyas-19/deploypulse.git

cd deploypulse
```

**Step 2: Backend setup**

```bash
cd server

npm install
```

Create the environment file:

**Windows:**

```bash
copy .env.example .env
```

**macOS/Linux:**

```bash
cp .env.example .env
```

Configure `server/.env`:

```env
MONGO_URI=mongodb+srv://<username>:<password>@<cluster-host>/deploypulse?retryWrites=true&w=majority

PORT=5000

JWT_SECRET=<your-secure-random-secret>

JWT_EXPIRES_IN=7d
```

Add your MongoDB Atlas connection string and generate a secure JWT secret. Also whitelist your IP address in MongoDB Atlas Network Access.

**Step 3: Frontend setup**

```bash
cd ../client

npm install
```

### Run Locally

Open two terminals in VS Code.

**Terminal 1 — Backend**

```bash
cd server

npm run seed

npm run dev
```

Backend: `http://localhost:5000`

**Terminal 2 — Frontend**

```bash
cd client

npm run dev
```

Frontend: `http://localhost:5173`

Open `http://localhost:5173` and click **Fill in demo account**.

### Demo Credentials

| Field | Value |
| :--- | :--- |
| Email | `demo@deploypulse.dev` |
| Password | `demo12345` |

### Automated Verification (56 Assertions)

With the backend running, execute the end-to-end smoke test suite:

```bash
cd server

node scripts/smoke-auth.js
```

**8 checks:** Authentication, duplicate registration (409), and password redaction.

```bash
node scripts/smoke-services.js
```

**11 checks:** CRUD, unique index, and cross-user 404 isolation.

```bash
node scripts/smoke-deployments.js
```

**20 checks:** Timestamp rules, restoration workflow, and pagination.

```bash
node scripts/smoke-metrics.js
```

**17 checks:** DORA aggregation verified against hand-calculated values.

---

## 7. AI Development Experience (Code0)

I used the **Code0 VS Code Extension (`frigga.code0` via OpenRouter)** following a verify-first workflow, inspecting every plan and suggestion before applying changes.

Full development details are documented in `docs/CODE0_LOG.md`.

### Design & Edge-Case Review

**Reference:** `docs/DESIGN.md`

- Audited data models and DORA formulas.
- Accepted ISO 8601 UTC date handling and zero-division guards.
- Rejected a database trigger suggestion and implemented a Mongoose `pre('validate')` hook instead.
- Corrected empty-metric defaults from `0` to `null` (N/A) so empty periods do not falsely appear Elite.

### Express Skeleton Scaffolding

**Reference:** `server/src/`

- Approved Code0's three-task plan after adding Context and Verification sections.
- When the free-tier daily request cap paused the turn after writing files, I cancelled extra requests.
- Inspected all generated files manually.
- Verified `/api/health` and JSON 404 responses locally.

### Frontend Accessibility & Error Audit

**Reference:** `ServicesPage.jsx` and `client.js`

- Applied Code0's accessibility improvements:
  - `role="alert"` on validation errors.
  - `scope="col"` on table headers.
- Rejected its advice to skip `res.json()` on `!res.ok` responses because the backend returns structured JSON validation errors on HTTP 4xx responses.

---

## 8. Known Limitations

- **Token Storage:** JWTs are stored in `localStorage` for simplicity. A production release should migrate to `httpOnly`, `Secure` cookies.
- **Restore Timestamp:** Clicking Mark Restored in the UI logs the current timestamp. Backdating is available via `PATCH /api/deployments/:id/restore`.
- **Deployment Editing:** Deployments can be created, restored, filtered, and deleted in the UI, while full editing is supported via `PUT /api/deployments/:id`.
- **Dev Dependency Advisory:** `npm audit` reports two moderate advisories in `minimatch` via dev-only `nodemon`. `npm audit --omit=dev` confirms zero production vulnerabilities.

---

## 9. License

MIT License