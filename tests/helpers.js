import request from 'supertest';

const hasEnv = Boolean(process.env.MONGODB_URI && process.env.JWT_SECRET);

export const canRunIntegrationTests = () => hasEnv;

export const makeRegisterPayload = (overrides = {}) => ({
  name: 'Test User',
  email: `user_${Date.now()}_${Math.random().toString(16).slice(2)}@example.com`,
  password: 'Password123!',
  ...overrides,
});

export const registerAndLogin = async (app, overrides = {}) => {
  const payload = makeRegisterPayload(overrides);
  const registerRes = await request(app).post('/api/auth/register').send(payload);
  return { payload, registerRes };
};
