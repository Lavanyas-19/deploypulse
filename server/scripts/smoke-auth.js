// Quick end-to-end check of the auth API. Start the server first (npm run dev).
const BASE = 'http://localhost:5000/api/auth';
const email = `test${Date.now()}@example.com`;
let token;

const call = async (path, method, body, tok) => {
  const res = await fetch(BASE + path, {
    method,
    headers: {
      'Content-Type': 'application/json',
      ...(tok ? { Authorization: `Bearer ${tok}` } : {}),
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  return { status: res.status, json: await res.json() };
};

const check = (name, ok, extra = '') => console.log(`${ok ? 'PASS' : 'FAIL'}  ${name} ${extra}`);

(async () => {
  let r = await call('/register', 'POST', { name: 'Test User', email, password: 'password123' });
  check('register returns 201 and a token', r.status === 201 && !!r.json.data?.token, `(${r.status})`);
  check('register does not leak the password', !JSON.stringify(r.json).includes('password'));

  r = await call('/register', 'POST', { name: 'Test User', email, password: 'password123' });
  check('duplicate email returns 409', r.status === 409, `(${r.status})`);

  r = await call('/register', 'POST', { name: 'A', email: 'bad', password: '123' });
  check('invalid input returns 400 with field errors', r.status === 400 && r.json.errors.length >= 3, `(${r.status})`);

  r = await call('/login', 'POST', { email, password: 'password123' });
  token = r.json.data?.token;
  check('login returns 200 and a token', r.status === 200 && !!token, `(${r.status})`);

  r = await call('/login', 'POST', { email, password: 'wrongpassword' });
  check('wrong password returns 401', r.status === 401, `(${r.status})`);

  r = await call('/me', 'GET', null, token);
  check('/me with token returns the user', r.status === 200 && r.json.data.user.email === email, `(${r.status})`);

  r = await call('/me', 'GET');
  check('/me without token returns 401', r.status === 401, `(${r.status})`);
})();