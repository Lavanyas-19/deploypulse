// End-to-end check of the services API. Start the server first (npm run dev).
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
const newUser = async (label) => {
  const r = await call('/auth/register', 'POST', { name: label, email: `${label}${Date.now()}@example.com`, password: 'password123' });
  return r.json.data.token;
};

(async () => {
  const alice = await newUser('alice');
  const bob = await newUser('bob');

  let r = await call('/services', 'GET');
  check('no token returns 401', r.status === 401, `(${r.status})`);

  r = await call('/services', 'POST', { name: 'payments-api', description: 'Handles payments', repoUrl: 'https://github.com/acme/payments' }, alice);
  const id = r.json.data?.service?._id;
  check('create returns 201', r.status === 201 && !!id, `(${r.status})`);

  r = await call('/services', 'POST', { name: 'payments-api' }, alice);
  check('duplicate name for same user returns 409', r.status === 409, `(${r.status})`);

  r = await call('/services', 'POST', { name: 'payments-api' }, bob);
  check('same name for another user is allowed', r.status === 201, `(${r.status})`);

  r = await call('/services', 'POST', { name: 'x', repoUrl: 'not-a-url' }, alice);
  check('invalid input returns 400', r.status === 400 && r.json.errors.length >= 2, `(${r.status})`);

  r = await call('/services', 'GET', null, alice);
  check('list returns only my services', r.status === 200 && r.json.data.services.length === 1, `(${r.status})`);

  r = await call(`/services/${id}`, 'PUT', { name: 'payments-api-v2' }, bob);
  check("another user cannot update my service (404)", r.status === 404, `(${r.status})`);

  r = await call(`/services/${id}`, 'PUT', { name: 'payments-api-v2' }, alice);
  check('update my service returns 200', r.status === 200 && r.json.data.service.name === 'payments-api-v2', `(${r.status})`);

  r = await call('/services/123', 'DELETE', null, alice);
  check('invalid id returns 400', r.status === 400, `(${r.status})`);

  r = await call(`/services/${id}`, 'DELETE', null, bob);
  check("another user cannot delete my service (404)", r.status === 404, `(${r.status})`);

  r = await call(`/services/${id}`, 'DELETE', null, alice);
  check('delete my service returns 200', r.status === 200, `(${r.status})`);
})();