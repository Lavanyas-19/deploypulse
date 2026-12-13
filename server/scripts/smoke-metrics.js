// Checks the DORA metrics against hand-calculated values. Start the server first (npm run dev).
const API = 'http://localhost:5000/api';
const MIN = 60 * 1000;
const HOUR = 60 * MIN;
const DAY = 24 * HOUR;

const call = async (path, method = 'GET', body, token) => {
  const res = await fetch(API + path, {
    method,
    headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) },
    body: body ? JSON.stringify(body) : undefined,
  });
  return { status: res.status, json: await res.json() };
};
const check = (name, ok, extra = '') => console.log(`${ok ? 'PASS' : 'FAIL'}  ${name} ${extra}`);
const near = (a, b, eps) => typeof a === 'number' && Math.abs(a - b) < eps;
const ago = (ms) => new Date(Date.now() - ms);

(async () => {
  const reg = async (label) =>
    (await call('/auth/register', 'POST', { name: label, email: `${label}${Date.now()}@example.com`, password: 'password123' })).json.data.token;
  const alice = await reg('alice');
  const bob = await reg('bob');

  const svc1 = (await call('/services', 'POST', { name: 'checkout-api' }, alice)).json.data.service._id;
  const svc2 = (await call('/services', 'POST', { name: 'search-api' }, alice)).json.data.service._id;

  // service, environment, status, days ago, lead time (ms), restore time (ms, failures only)
  const add = async (service, environment, status, daysAgo, leadMs, restoreMs) => {
    const deployedAt = ago(daysAgo * DAY);
    const body = {
      service, environment, status, version: `v-${Math.random().toString(36).slice(2, 7)}`,
      commitTime: new Date(deployedAt.getTime() - leadMs).toISOString(),
      deployedAt: deployedAt.toISOString(),
    };
    if (restoreMs) body.restoredAt = new Date(deployedAt.getTime() + restoreMs).toISOString();
    const r = await call('/deployments', 'POST', body, alice);
    if (r.status !== 201) throw new Error(`Setup failed: ${JSON.stringify(r.json)}`);
  };

  // svc1 production: 4 successes (lead 1h, 2h, 3h, 6h), 1 failed (restored in 30 min), 1 rolled back (restored in 90 min)
  await add(svc1, 'production', 'success', 10, 1 * HOUR);
  await add(svc1, 'production', 'success', 8, 2 * HOUR);
  await add(svc1, 'production', 'success', 6, 3 * HOUR);
  await add(svc1, 'production', 'success', 4, 6 * HOUR);
  await add(svc1, 'production', 'failed', 5, 2 * HOUR, 30 * MIN);
  await add(svc1, 'production', 'rolled_back', 3, 1 * HOUR, 90 * MIN);
  await add(svc1, 'staging', 'success', 2, 1 * HOUR); // must be excluded by the default production filter
  await add(svc2, 'production', 'success', 2, 1 * HOUR);

  // Hand calculation for svc1 production over 30 days:
  //   frequency = 4 / 30 = 0.1333 per day, lead time = (1+2+3+6)/4 = 3h,
  //   failure rate = 2/6 = 33.33%, restore time = (30+90)/2 = 60 min
  let r = await call('/metrics/summary', 'GET');
  check('no token returns 401', r.status === 401, `(${r.status})`);

  r = await call(`/metrics/summary?service=${svc1}`, 'GET', null, alice);
  const d = r.json.data;
  check('counts are correct (6 total, 4 ok, 2 failed, 2 restored)',
    r.status === 200 && d.counts.total === 6 && d.counts.successful === 4 && d.counts.failed === 2 && d.counts.restored === 2, `(${JSON.stringify(d?.counts)})`);
  check('lead time is 3 hours', d.metrics.leadTimeMs === 3 * HOUR, `(${d.metrics.leadTimeMs})`);
  check('change failure rate is 33.33%', near(d.metrics.changeFailureRate, 33.333, 0.01), `(${d.metrics.changeFailureRate})`);
  check('time to restore is 60 minutes', d.metrics.timeToRestoreMs === 60 * MIN, `(${d.metrics.timeToRestoreMs})`);
  check('deployment frequency is 4/30 per day', near(d.metrics.deploymentFrequencyPerDay, 4 / 30, 0.001), `(${d.metrics.deploymentFrequencyPerDay})`);
  check('levels are medium / elite / low / high, overall low',
    d.levels.deploymentFrequency === 'medium' && d.levels.leadTime === 'elite' && d.levels.changeFailureRate === 'low' &&
    d.levels.timeToRestore === 'high' && d.levels.overall === 'low', `(${JSON.stringify(d.levels)})`);

  r = await call(`/metrics/summary?service=${svc1}&environment=staging`, 'GET', null, alice);
  check('staging filter: 1 deployment, 0% failure, no restore data',
    r.json.data.counts.total === 1 && r.json.data.metrics.changeFailureRate === 0 && r.json.data.metrics.timeToRestoreMs === null, `(${r.status})`);

  r = await call('/metrics/summary', 'GET', null, alice);
  check('all services in production: 7 deployments', r.json.data.counts.total === 7, `(${r.json.data?.counts?.total})`);

  r = await call(`/metrics/summary?service=${svc2}`, 'GET', null, alice);
  check('second service: 1 deployment', r.json.data.counts.total === 1, `(${r.json.data?.counts?.total})`);

  const from = ago(200 * DAY).toISOString();
  const to = ago(190 * DAY).toISOString();
  r = await call(`/metrics/summary?from=${from}&to=${to}`, 'GET', null, alice);
  const e = r.json.data;
  check('empty period returns nulls, not zeros',
    e.counts.total === 0 && e.metrics.changeFailureRate === null && e.metrics.leadTimeMs === null &&
    e.metrics.timeToRestoreMs === null && e.levels.overall === null, `(${r.status})`);

  r = await call(`/metrics/summary?from=${to}&to=${from}`, 'GET', null, alice);
  check('"from" after "to" returns 400', r.status === 400, `(${r.status})`);

  r = await call('/metrics/summary?environment=qa', 'GET', null, alice);
  check('invalid environment returns 400', r.status === 400, `(${r.status})`);

  r = await call('/metrics/summary', 'GET', null, bob);
  check("another user sees none of my data", r.status === 200 && r.json.data.counts.total === 0, `(${r.status})`);

  r = await call(`/metrics/trends?service=${svc1}&granularity=week`, 'GET', null, alice);
  const weekTotal = (r.json.data?.points || []).reduce((n, p) => n + p.counts.total, 0);
  check('weekly trend adds up to 6 deployments', r.status === 200 && weekTotal === 6, `(${weekTotal})`);

  r = await call(`/metrics/trends?service=${svc1}&granularity=day`, 'GET', null, alice);
  const dayTotal = (r.json.data?.points || []).reduce((n, p) => n + p.counts.total, 0);
  check('daily trend adds up to 6 deployments', r.status === 200 && dayTotal === 6, `(${dayTotal})`);

  r = await call('/metrics/trends?granularity=month', 'GET', null, alice);
  check('invalid granularity returns 400', r.status === 400, `(${r.status})`);
})().catch((err) => console.error('Test setup error:', err.message));