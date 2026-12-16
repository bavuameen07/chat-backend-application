import test from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import request from 'supertest';
import { MongoMemoryServer } from 'mongodb-memory-server';

let mongod;
let app;
let User;
let mailService;
const sentMails = [];
const GENERIC = 'If an account exists for that email, a password reset link has been sent.';

const extractToken = (mail) => {
  const match = `${mail.text}\n${mail.html}`.match(/token=([a-fA-F0-9]{64})/);
  assert.ok(match, 'reset email should contain a token link');
  return match[1];
};

test.before(async () => {
  mongod = await MongoMemoryServer.create();
  process.env.NODE_ENV = 'test';
  process.env.PORT = '5002';
  process.env.MONGODB_URI = mongod.getUri('chat_app_test');
  process.env.JWT_SECRET = 'test-secret-1234567890';
  process.env.JWT_EXPIRES_IN = '1h';
  process.env.CORS_ORIGIN = 'http://localhost:3000';
  process.env.PASSWORD_RESET_RATE_LIMIT_MAX = '1000';

  const { createApp } = await import('../src/app.js');
  const { connectDB } = await import('../src/config/db.js');
  ({ User } = await import('../src/models/User.js'));
  mailService = await import('../src/services/mail.service.js');
  mailService.setTransportForTests({
    sendMail: async (mail) => {
      sentMails.push(mail);
      return { messageId: `test-${sentMails.length}`, accepted: [mail.to], rejected: [] };
    },
  });
  app = createApp();
  await connectDB();
});

test.after(async () => {
  const { disconnectDB } = await import('../src/config/db.js');
  await disconnectDB();
  if (mongod) await mongod.stop();
});

async function registerUser(password = 'Password123!') {
  const email = `reset_${Date.now()}_${crypto.randomBytes(4).toString('hex')}@example.com`;
  const res = await request(app).post('/api/auth/register').send({ name: 'Reset User', email, password });
  assert.equal(res.status, 201);
  return { email, password, token: res.body.data.token };
}

test('Forgot password: generic response, hashed token stored, 15-min expiry, reset works end-to-end', async () => {
  const { email, token: preResetJwt } = await registerUser();
  await new Promise((r) => setTimeout(r, 1100)); // iat is second-granularity; issue pre-reset JWT in an earlier second
  const before = Date.now();
  const mailsBefore = sentMails.length;

  const forgot = await request(app).post('/api/auth/forgot-password').send({ email });
  assert.equal(forgot.status, 200);
  assert.equal(forgot.body.success, true);
  assert.equal(forgot.body.message, GENERIC);
  assert.equal(sentMails.length, mailsBefore + 1);

  const mail = sentMails[sentMails.length - 1];
  assert.equal(mail.to, email);
  const rawToken = extractToken(mail);

  const stored = await User.findOne({ email }).select('+passwordResetTokenHash +passwordResetExpires +passwordResetRequestedAt');
  assert.ok(stored.passwordResetTokenHash);
  assert.notEqual(stored.passwordResetTokenHash, rawToken, 'plain token must never be stored');
  assert.equal(
    stored.passwordResetTokenHash,
    crypto.createHash('sha256').update(rawToken).digest('hex'),
    'only the SHA-256 hash of the token is stored'
  );
  const ttlMs = new Date(stored.passwordResetExpires).getTime() - before;
  assert.ok(ttlMs > 14 * 60 * 1000 && ttlMs <= 15 * 60 * 1000 + 5000, `expiry ~15min, got ${ttlMs}ms`);

  // Reset with the emailed token
  const newPassword = 'NewPassword123!';
  const reset = await request(app).post('/api/auth/reset-password').send({
    token: rawToken,
    password: newPassword,
    confirmPassword: newPassword,
  });
  assert.equal(reset.status, 200);
  assert.equal(reset.body.success, true);

  // Token is single-use: cleared in DB and reuse is rejected
  const afterReset = await User.findOne({ email }).select('+passwordResetTokenHash +passwordResetExpires');
  assert.ok(!afterReset.passwordResetTokenHash, 'token hash cleared after use');
  assert.ok(!afterReset.passwordResetExpires, 'token expiry cleared after use');
  const reuse = await request(app).post('/api/auth/reset-password').send({
    token: rawToken,
    password: 'AnotherPass123!',
    confirmPassword: 'AnotherPass123!',
  });
  assert.equal(reuse.status, 400);
  assert.equal(reuse.body.message, 'Invalid or expired reset token');

  // Old password no longer works, new password does
  const oldLogin = await request(app).post('/api/auth/login').send({ email, password: 'Password123!' });
  assert.equal(oldLogin.status, 401);
  const newLogin = await request(app).post('/api/auth/login').send({ email, password: newPassword });
  assert.equal(newLogin.status, 200);

  // JWT issued before the reset is invalidated
  const meOld = await request(app).get('/api/auth/me').set('Authorization', `Bearer ${preResetJwt}`);
  assert.equal(meOld.status, 401);
  assert.equal(meOld.body.code, 'PASSWORD_CHANGED');
});

test('Forgot password for unknown email: identical generic response, no email sent', async () => {
  const mailsBefore = sentMails.length;
  const res = await request(app).post('/api/auth/forgot-password').send({ email: `nobody_${Date.now()}@example.com` });
  assert.equal(res.status, 200);
  assert.equal(res.body.message, GENERIC);
  assert.equal(sentMails.length, mailsBefore);
});

test('Issuing a new reset token invalidates the previous one', async () => {
  const { email } = await registerUser();
  await request(app).post('/api/auth/forgot-password').send({ email });
  const first = extractToken(sentMails[sentMails.length - 1]);

  // Move past the 60s resend cooldown, then request a second token.
  await User.updateOne({ email }, { $set: { passwordResetRequestedAt: new Date(Date.now() - 61_000) } });
  await request(app).post('/api/auth/forgot-password').send({ email });
  const second = extractToken(sentMails[sentMails.length - 1]);
  assert.notEqual(first, second);

  const stale = await request(app).post('/api/auth/reset-password').send({
    token: first,
    password: 'NewPassword123!',
    confirmPassword: 'NewPassword123!',
  });
  assert.equal(stale.status, 400);

  const fresh = await request(app).post('/api/auth/reset-password').send({
    token: second,
    password: 'NewPassword123!',
    confirmPassword: 'NewPassword123!',
  });
  assert.equal(fresh.status, 200);
});

test('Expired and wrong tokens are rejected without changing the password', async () => {
  const { email, password } = await registerUser();
  await request(app).post('/api/auth/forgot-password').send({ email });
  const rawToken = extractToken(sentMails[sentMails.length - 1]);

  await User.updateOne({ email }, { $set: { passwordResetExpires: new Date(Date.now() - 1000) } });
  const expired = await request(app).post('/api/auth/reset-password').send({
    token: rawToken,
    password: 'NewPassword123!',
    confirmPassword: 'NewPassword123!',
  });
  assert.equal(expired.status, 400);
  assert.equal(expired.body.message, 'Invalid or expired reset token');

  const wrong = await request(app).post('/api/auth/reset-password').send({
    token: 'a'.repeat(64),
    password: 'NewPassword123!',
    confirmPassword: 'NewPassword123!',
  });
  assert.equal(wrong.status, 400);

  const login = await request(app).post('/api/auth/login').send({ email, password });
  assert.equal(login.status, 200, 'original password must be unchanged');
});

test('Reset validation: short password and mismatched confirmation are rejected', async () => {
  const { email } = await registerUser();
  await request(app).post('/api/auth/forgot-password').send({ email });
  const rawToken = extractToken(sentMails[sentMails.length - 1]);

  const short = await request(app).post('/api/auth/reset-password').send({
    token: rawToken,
    password: 'short',
    confirmPassword: 'short',
  });
  assert.equal(short.status, 400);
  assert.equal(short.body.success, false);

  const mismatch = await request(app).post('/api/auth/reset-password').send({
    token: rawToken,
    password: 'NewPassword123!',
    confirmPassword: 'Different123!',
  });
  assert.equal(mismatch.status, 400);

  // Failed validation must not consume the token.
  const ok = await request(app).post('/api/auth/reset-password').send({
    token: rawToken,
    password: 'NewPassword123!',
    confirmPassword: 'NewPassword123!',
  });
  assert.equal(ok.status, 200);
});

test('Forgot password returns a safe error and clears the token when email delivery fails', async () => {
  const { email } = await registerUser();
  mailService.setTransportForTests({
    sendMail: async () => { throw new Error('SMTP connection refused'); },
  });
  try {
    const res = await request(app).post('/api/auth/forgot-password').send({ email });
    assert.equal(res.status, 503);
    assert.equal(res.body.code, 'EMAIL_DELIVERY_FAILED');
    assert.equal(res.body.message, 'Unable to send password reset email. Please try again later.');
    const user = await User.findOne({ email }).select('+passwordResetTokenHash +passwordResetExpires');
    assert.ok(!user.passwordResetTokenHash);
    assert.ok(!user.passwordResetExpires);
  } finally {
    mailService.setTransportForTests({
      sendMail: async (mail) => { sentMails.push(mail); return { messageId: 'restored', accepted: [mail.to], rejected: [] }; },
    });
  }
});

test('Forgot password rejects SMTP results that do not accept the recipient', async () => {
  const { email } = await registerUser();
  mailService.setTransportForTests({
    sendMail: async () => ({ accepted: [], rejected: [email] }),
  });
  try {
    const res = await request(app).post('/api/auth/forgot-password').send({ email });
    assert.equal(res.status, 503);
    assert.equal(res.body.code, 'EMAIL_DELIVERY_FAILED');
  } finally {
    mailService.setTransportForTests({
      sendMail: async (mail) => { sentMails.push(mail); return { messageId: 'restored', accepted: [mail.to], rejected: [] }; },
    });
  }
});
