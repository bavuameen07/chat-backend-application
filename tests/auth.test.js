import test from 'node:test';
import assert from 'node:assert/strict';
import mongoose from 'mongoose';
import request from 'supertest';
import { MongoMemoryServer } from 'mongodb-memory-server';

let mongod;
let app;

test.before(async () => {
  mongod = await MongoMemoryServer.create();
  process.env.NODE_ENV = 'test';
  process.env.PORT = process.env.PORT && process.env.PORT !== '0' ? process.env.PORT : '5001';
  process.env.MONGODB_URI = mongod.getUri('chat_app_test');
  process.env.JWT_SECRET = process.env.JWT_SECRET || 'test-secret-1234567890';
  process.env.JWT_EXPIRES_IN = process.env.JWT_EXPIRES_IN || '1h';
  process.env.CORS_ORIGIN = process.env.CORS_ORIGIN || 'http://localhost:3000';

  // Dynamic imports ensure test env vars are set before app/config modules are evaluated.
  const { createApp } = await import('../src/app.js');
  const { connectDB } = await import('../src/config/db.js');
  app = createApp();
  await connectDB();
});

test.after(async () => {
  const { disconnectDB } = await import('../src/config/db.js');
  await disconnectDB();
  if (mongod) await mongod.stop();
});

test('GET /api/health returns ok', async () => {
  const res = await request(app).get('/api/health');
  assert.equal(res.status, 200);
  assert.equal(res.body.success, true);
  assert.equal(res.body.data.status, 'ok');
  assert.equal(res.body.data.db.state, 'connected');
});

test('Auth flow: register, login, me, logout, reject blacklisted token', async () => {
  const email = `alice_${Date.now()}@example.com`;
  const password = 'Password123!';

  const registerRes = await request(app).post('/api/auth/register').send({
    name: 'Alice',
    email,
    password,
  });
  assert.equal(registerRes.status, 201);
  assert.equal(registerRes.body.success, true);
  assert.ok(registerRes.body.data.token);
  assert.equal(registerRes.body.data.user.email, email.toLowerCase());
  assert.equal(registerRes.body.data.user.password, undefined);

  const loginRes = await request(app).post('/api/auth/login').send({ email, password });
  assert.equal(loginRes.status, 200);
  assert.ok(loginRes.body.data.token);
  const token = loginRes.body.data.token;

  const meRes = await request(app).get('/api/auth/me').set('Authorization', `Bearer ${token}`);
  assert.equal(meRes.status, 200);
  assert.equal(meRes.body.data.user.email, email.toLowerCase());

  const logoutRes = await request(app).post('/api/auth/logout').set('Authorization', `Bearer ${token}`);
  assert.equal(logoutRes.status, 200);
  assert.equal(logoutRes.body.success, true);

  const meAfterLogout = await request(app).get('/api/auth/me').set('Authorization', `Bearer ${token}`);
  assert.equal(meAfterLogout.status, 401);
  assert.equal(meAfterLogout.body.success, false);
});

test('Auth validation and duplicate email are handled', async () => {
  const bad = await request(app).post('/api/auth/register').send({ name: 'A', email: 'bad', password: '123' });
  assert.equal(bad.status, 400);
  assert.equal(bad.body.success, false);

  const email = `dup_${Date.now()}@example.com`;
  const payload = { name: 'Dup User', email, password: 'Password123!' };
  const first = await request(app).post('/api/auth/register').send(payload);
  assert.equal(first.status, 201);
  const second = await request(app).post('/api/auth/register').send(payload);
  assert.equal(second.status, 409);
  assert.equal(second.body.success, false);
});
