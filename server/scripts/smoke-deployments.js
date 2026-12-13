// End-to-end check of the deployments API. Start the server first (npm run dev).
const API = 'http://localhost:5000/api';

const call = async (path, method = 'GET', body, token) => {
  const res = await fetch(API + path, {
    method,
    headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) },
    body: body ? JSON.stringify(body) : undefined,
  });
  return { status: res.status, json: await res.json() };
};
const check = (name, ok, extra = '') => console.log(`${ok ? 'PASS' : 'FAIL'}  ${name} ${extra}`);
const iso = (msAgo) => new Date(Date.now() - msAgo).toISOString();
const HOUR = 3600 * 1000;

(async () => {
  const reg = async (label) =>
    (await call('/auth/register', 'POST', { name: label, email: `${label}${Date.now()}@example.com`, password: 'password123' })).json.data.token;
  const alice = await reg('alice');
  const bob = await reg('bob');

  const svc = (await call('/services', 'POST', { name: 'payments-api' }, alice)).json.data.service._id;
  const bobSvc = (await call('/services', 'POST', { name: 'bobs-api' }, bob)).json.data.service._id;

  const good = { service: svc, environment: 'production', version: 'v1.0.0', commitTime: iso(3 * HOUR), deployedAt: iso(2 * HOUR), status: 'success' };

  let r = await call('/deployments', 'GET');
  check('no token returns 401', r.status === 401, `(${r.status})`);

  r = await call('/deployments', 'POST', good, alice);
  const okId = r.json.data?.deployment?._id;
  check('create success deployment returns 201', r.status === 201 && !!okId, `(${r.status})`);

  r = await call('/deployments', 'POST', { ...good, deployedAt: iso(4 * HOUR) }, alice);
  check('deployedAt before commitTime returns 400', r.status === 400, `(${r.status})`);

  r = await call('/deployments', 'POST', { ...good, deployedAt: new Date(Date.now() + 24 * HOUR).toISOString() }, alice);
  check('deployedAt in the future returns 400', r.status === 400, `(${r.status})`);

  r = await call('/deployments', 'POST', { ...good, restoredAt: iso(1 * HOUR) }, alice);
  check('restoredAt on a success deployment returns 400', r.status === 400, `(${r.status})`);

  r = await call('/deployments', 'POST', { ...good, environment: 'qa', status: 'broken' }, alice);
  check('invalid enum values return 400', r.status === 400 && r.json.errors.length >= 2, `(${r.status})`);

  r = await call('/deployments', 'POST', { ...good, service: bobSvc }, alice);
  check("cannot deploy to another user's service (404)", r.status === 404, `(${r.status})`);

  r = await call('/deployments', 'POST', { ...good, status: 'failed', version: 'v1.0.1', deployedAt: iso(90 * 60 * 1000) }, alice);
  const failedId = r.json.data?.deployment?._id;
  check('create failed deployment returns 201', r.status === 201 && !!failedId, `(${r.status})`);

  r = await call(`/deployments/${failedId}/restore`, 'PATCH', { restoredAt: iso(30 * 60 * 1000) }, alice);
  check('restore failed deployment returns 200', r.status === 200 && !!r.json.data.deployment.restoredAt, `(${r.status})`);

  r = await call(`/deployments/${failedId}/restore`, 'PATCH', { restoredAt: iso(5 * HOUR) }, alice);
  check('restore time before deployment returns 400', r.status === 400, `(${r.status})`);

  r = await call(`/deployments/${okId}/restore`, 'PATCH', { restoredAt: iso(1 * HOUR) }, alice);
  check('cannot restore a success deployment (400)', r.status === 400, `(${r.status})`);

  r = await call('/deployments?status=failed', 'GET', null, alice);
  check('filter by status works', r.status === 200 && r.json.data.deployments.length === 1, `(${r.status})`);

  r = await call('/deployments?limit=1&page=2', 'GET', null, alice);
  check('pagination works', r.status === 200 && r.json.data.deployments.length === 1 && r.json.data.pagination.total === 2, `(${r.status})`);

  r = await call('/deployments?limit=500', 'GET', null, alice);
  check('limit above 100 returns 400', r.status === 400, `(${r.status})`);

  r = await call('/deployments', 'GET', null, bob);
  check("another user sees none of my deployments", r.status === 200 && r.json.data.deployments.length === 0, `(${r.status})`);

  r = await call(`/deployments/${okId}`, 'GET', null, bob);
  check("another user cannot read my deployment (404)", r.status === 404, `(${r.status})`);

  r = await call(`/deployments/${okId}`, 'PUT', { ...good, version: 'v1.0.0-hotfix' }, alice);
  check('update returns 200', r.status === 200 && r.json.data.deployment.version === 'v1.0.0-hotfix', `(${r.status})`);

  r = await call(`/deployments/${okId}`, 'PUT', { ...good, deployedAt: iso(9 * HOUR) }, alice);
  check('update with invalid dates returns 400', r.status === 400, `(${r.status})`);

  r = await call(`/deployments/${okId}`, 'DELETE', null, bob);
  check("another user cannot delete my deployment (404)", r.status === 404, `(${r.status})`);

  r = await call(`/deployments/${okId}`, 'DELETE', null, alice);
  check('delete returns 200', r.status === 200, `(${r.status})`);
})();