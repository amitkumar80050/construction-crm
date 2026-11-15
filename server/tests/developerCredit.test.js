const test = require('node:test');
const assert = require('node:assert/strict');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const developerCreditController = require('../controllers/developerCreditController');
const { developerCreditAuth, parseCookies } = require('../middleware/developerCreditAuth');

const createMockRes = () => {
  const res = {
    statusCode: 200,
    headers: {},
    cookies: {},
    body: null,
    status(code) {
      this.statusCode = code;
      return this;
    },
    json(data) {
      this.body = data;
      return this;
    },
    cookie(name, val, options) {
      this.cookies[name] = { val, options };
      return this;
    },
    clearCookie(name, options) {
      this.cookies[name] = { val: null, cleared: true, options };
      return this;
    },
  };
  return res;
};

test('1. Portal is disabled by default or when DEV_CREDIT_ENABLED is not true', async () => {
  const origEnabled = process.env.DEV_CREDIT_ENABLED;
  delete process.env.DEV_CREDIT_ENABLED;

  const res = createMockRes();
  developerCreditController.getStatus({}, res);
  assert.equal(res.statusCode, 200);
  assert.equal(res.body.enabled, false);

  const loginRes = createMockRes();
  await developerCreditController.login({ body: { username: 'test', password: 'password' } }, loginRes);
  assert.equal(loginRes.statusCode, 403);
  assert.equal(loginRes.body.success, false);

  process.env.DEV_CREDIT_ENABLED = origEnabled;
});

test('2. Missing or malformed login fields return 400', async () => {
  process.env.DEV_CREDIT_ENABLED = 'true';
  process.env.DEV_CREDIT_USERNAME = 'dev_architect';
  process.env.DEV_CREDIT_PASSWORD_HASH = '$2a$12$somehashhere';
  process.env.DEV_CREDIT_JWT_SECRET = 'super-secret-dev-jwt-key';

  const testCases = [
    {},
    { username: '' },
    { username: 'dev_architect', password: '' },
    { username: 12345, password: 'password' },
    { username: 'dev_architect', password: 'a'.repeat(200) }, // exceeds 128 chars
  ];

  for (const body of testCases) {
    const res = createMockRes();
    await developerCreditController.login({ body }, res);
    assert.equal(res.statusCode, 400);
    assert.equal(res.body.success, false);
  }
});

test('3. Invalid username or password returns 401 generic error', async () => {
  const salt = await bcrypt.genSalt(10);
  const hash = await bcrypt.hash('CorrectDevPassword123!', salt);

  process.env.DEV_CREDIT_ENABLED = 'true';
  process.env.DEV_CREDIT_USERNAME = 'dev_architect';
  process.env.DEV_CREDIT_PASSWORD_HASH = hash;
  process.env.DEV_CREDIT_JWT_SECRET = 'test-dev-secret-jwt-12345';

  // Wrong password
  const res1 = createMockRes();
  await developerCreditController.login(
    { body: { username: 'dev_architect', password: 'WrongPassword!' } },
    res1
  );
  assert.equal(res1.statusCode, 401);
  assert.equal(res1.body.message, 'Invalid developer credentials.');

  // Wrong username
  const res2 = createMockRes();
  await developerCreditController.login(
    { body: { username: 'intruder', password: 'CorrectDevPassword123!' } },
    res2
  );
  assert.equal(res2.statusCode, 401);
  assert.equal(res2.body.message, 'Invalid developer credentials.');
});

test('4. Valid developer login issues JWT and HttpOnly cookie', async () => {
  const salt = await bcrypt.genSalt(10);
  const hash = await bcrypt.hash('CorrectDevPassword123!', salt);

  process.env.DEV_CREDIT_ENABLED = 'true';
  process.env.DEV_CREDIT_USERNAME = 'dev_architect';
  process.env.DEV_CREDIT_PASSWORD_HASH = hash;
  process.env.DEV_CREDIT_JWT_SECRET = 'test-dev-secret-jwt-12345';

  const res = createMockRes();
  await developerCreditController.login(
    { body: { username: 'dev_architect', password: 'CorrectDevPassword123!' } },
    res
  );

  assert.equal(res.statusCode, 200);
  assert.equal(res.body.success, true);
  assert.ok(res.body.token);
  assert.ok(res.cookies.dev_credit_session);
  assert.equal(res.cookies.dev_credit_session.options.httpOnly, true);

  // Verify token properties
  const decoded = jwt.verify(res.body.token, process.env.DEV_CREDIT_JWT_SECRET, {
    issuer: 'construction-crm-dev-portal',
    audience: 'developer-credit',
  });
  assert.equal(decoded.sub, 'dev_architect');
  assert.equal(decoded.scope, 'developer-credit');
});

test('5. Unauthorized access to profile is rejected by middleware', async () => {
  process.env.DEV_CREDIT_ENABLED = 'true';
  process.env.DEV_CREDIT_JWT_SECRET = 'test-dev-secret-jwt-12345';

  // No cookie or header
  const req1 = { headers: {} };
  const res1 = createMockRes();
  let nextCalled1 = false;
  developerCreditAuth(req1, res1, () => { nextCalled1 = true; });
  assert.equal(nextCalled1, false);
  assert.equal(res1.statusCode, 401);

  // Invalid signature token
  const fakeToken = jwt.sign({ sub: 'attacker', scope: 'developer-credit' }, 'wrong-secret');
  const req2 = { headers: { authorization: `Bearer ${fakeToken}` } };
  const res2 = createMockRes();
  let nextCalled2 = false;
  developerCreditAuth(req2, res2, () => { nextCalled2 = true; });
  assert.equal(nextCalled2, false);
  assert.equal(res2.statusCode, 401);
});

test('6. Valid session permits profile retrieval with safe sanitization', async () => {
  process.env.DEV_CREDIT_ENABLED = 'true';
  process.env.DEV_CREDIT_JWT_SECRET = 'test-dev-secret-jwt-12345';
  process.env.DEV_CREDIT_NAME = 'Amit Kumar';
  process.env.DEV_CREDIT_ROLE = 'Lead Systems Architect';
  process.env.DEV_CREDIT_PROJECT = 'Construction CRM';
  process.env.DEV_CREDIT_PORTFOLIO = 'https://www.techbuzzsolution.com';
  process.env.DEV_CREDIT_CONTACT = 'info@techbuzzsolution.com';
  process.env.DEV_CREDIT_GITHUB = 'https://github.com/techbuzz';

  const token = jwt.sign(
    { sub: 'dev_architect', scope: 'developer-credit' },
    process.env.DEV_CREDIT_JWT_SECRET,
    { expiresIn: '15m', issuer: 'construction-crm-dev-portal', audience: 'developer-credit' }
  );

  const req = { headers: { cookie: `dev_credit_session=${token}` } };
  const authRes = createMockRes();
  let nextCalled = false;
  developerCreditAuth(req, authRes, () => { nextCalled = true; });
  assert.equal(nextCalled, true);

  const profileRes = createMockRes();
  developerCreditController.getProfile(req, profileRes);
  assert.equal(profileRes.statusCode, 200);
  assert.equal(profileRes.body.data.name, 'Amit Kumar');
  assert.equal(profileRes.body.data.role, 'Lead Systems Architect');
  assert.equal(profileRes.body.data.portfolio, 'https://www.techbuzzsolution.com/');
  assert.equal(profileRes.body.data.contact, 'info@techbuzzsolution.com');
  assert.equal(profileRes.body.data.verifiedSession, true);
});

test('7. Logout clears developer session cookie', () => {
  const res = createMockRes();
  developerCreditController.logout({}, res);
  assert.equal(res.statusCode, 200);
  assert.ok(res.cookies.dev_credit_session.cleared);
});

test('8. URL sanitization permits only http and https', () => {
  assert.equal(developerCreditController.sanitizeUrl('javascript:alert(1)'), '');
  assert.equal(developerCreditController.sanitizeUrl('data:text/html,bad'), '');
  assert.equal(developerCreditController.sanitizeUrl('https://example.com/me'), 'https://example.com/me');
  assert.equal(developerCreditController.sanitizeUrl('http://example.com'), 'http://example.com/');
});

