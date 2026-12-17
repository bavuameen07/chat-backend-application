import test from 'node:test';
import assert from 'node:assert/strict';
import request from 'supertest';
import { MongoMemoryServer } from 'mongodb-memory-server';

let mongod;
let app;

const register = async (name) => {
  const email = `${name.toLowerCase()}_${Date.now()}_${Math.random().toString(16).slice(2)}@example.com`;
  const res = await request(app).post('/api/auth/register').send({
    name,
    email,
    password: 'Password123!',
  });
  assert.equal(res.status, 201);
  return { token: res.body.data.token, user: res.body.data.user, email };
};

test.before(async () => {
  mongod = await MongoMemoryServer.create();
  process.env.NODE_ENV = 'test';
  process.env.PORT = process.env.PORT && process.env.PORT !== '0' ? process.env.PORT : '5001';
  process.env.MONGODB_URI = mongod.getUri('chat_app_test_chat');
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

test('Direct conversation is created once and reused', async () => {
  const a = await register('Alice');
  const b = await register('Bob');

  const first = await request(app)
    .post('/api/conversations/direct')
    .set('Authorization', `Bearer ${a.token}`)
    .send({ participantId: b.user._id });
  assert.equal(first.status, 201);
  const convoId = first.body.data.conversation._id;
  assert.equal(first.body.data.conversation.type, 'direct');

  const second = await request(app)
    .post('/api/conversations/direct')
    .set('Authorization', `Bearer ${a.token}`)
    .send({ participantId: b.user._id });
  assert.equal(second.status, 201);
  assert.equal(second.body.data.conversation._id, convoId);

  const list = await request(app)
    .get('/api/conversations')
    .set('Authorization', `Bearer ${a.token}`);
  assert.equal(list.status, 200);
  assert.equal(list.body.data.conversations.length, 1);
});

test('Group conversation: create, add/remove member, unauthorized access blocked', async () => {
  const a = await register('Owner');
  const b = await register('Member');
  const c = await register('Outsider');

  const createGroup = await request(app)
    .post('/api/conversations/group')
    .set('Authorization', `Bearer ${a.token}`)
    .send({ name: 'Project Team', participantIds: [b.user._id] });
  assert.equal(createGroup.status, 201);
  const group = createGroup.body.data.conversation;
  assert.equal(group.type, 'group');
  assert.equal(group.name, 'Project Team');

  // outsider cannot fetch
  const forbidden = await request(app)
    .get(`/api/conversations/${group._id}`)
    .set('Authorization', `Bearer ${c.token}`);
  assert.equal(forbidden.status, 403);

  // add outsider (by admin)
  const add = await request(app)
    .post(`/api/conversations/${group._id}/members/${c.user._id}`)
    .set('Authorization', `Bearer ${a.token}`);
  assert.equal(add.status, 200);
  assert.ok(add.body.data.conversation.participants.some((p) => p._id === c.user._id));

  // remove outsider
  const remove = await request(app)
    .delete(`/api/conversations/${group._id}/members/${c.user._id}`)
    .set('Authorization', `Bearer ${a.token}`);
  assert.equal(remove.status, 200);
  assert.ok(!remove.body.data.conversation.participants.some((p) => p._id === c.user._id));
});

test('Messages: send, list with pagination, read receipts, delete for me/everyone', async () => {
  const a = await register('Sender');
  const b = await register('Receiver');

  const convoRes = await request(app)
    .post('/api/conversations/direct')
    .set('Authorization', `Bearer ${a.token}`)
    .send({ participantId: b.user._id });
  const convoId = convoRes.body.data.conversation._id;

  // send 3 messages
  const m1 = await request(app)
    .post(`/api/conversations/${convoId}/messages`)
    .set('Authorization', `Bearer ${a.token}`)
    .send({ text: 'Hello 1' });
  const m2 = await request(app)
    .post(`/api/conversations/${convoId}/messages`)
    .set('Authorization', `Bearer ${a.token}`)
    .send({ text: 'Hello 2' });
  const m3 = await request(app)
    .post(`/api/conversations/${convoId}/messages`)
    .set('Authorization', `Bearer ${a.token}`)
    .send({ text: 'Hello 3' });
  assert.equal(m1.status, 201);
  assert.equal(m2.status, 201);
  assert.equal(m3.status, 201);

  const list1 = await request(app)
    .get(`/api/conversations/${convoId}/messages?limit=2`)
    .set('Authorization', `Bearer ${b.token}`);
  assert.equal(list1.status, 200);
  assert.equal(list1.body.data.messages.length, 2);
  assert.equal(list1.body.meta.hasMore, true);
  assert.ok(list1.body.meta.nextCursor);

  const list2 = await request(app)
    .get(`/api/conversations/${convoId}/messages?limit=2&cursor=${encodeURIComponent(list1.body.meta.nextCursor)}`)
    .set('Authorization', `Bearer ${b.token}`);
  assert.equal(list2.status, 200);
  assert.equal(list2.body.data.messages.length, 1);

  // mark read
  const readRes = await request(app)
    .post(`/api/conversations/${convoId}/read`)
    .set('Authorization', `Bearer ${b.token}`);
  assert.equal(readRes.status, 200);
  assert.equal(readRes.body.success, true);

  // delete for me
  const delMe = await request(app)
    .delete(`/api/messages/${m1.body.data.message._id}?mode=me`)
    .set('Authorization', `Bearer ${b.token}`);
  assert.equal(delMe.status, 200);

  const afterDelMe = await request(app)
    .get(`/api/conversations/${convoId}/messages?limit=10`)
    .set('Authorization', `Bearer ${b.token}`);
  assert.equal(afterDelMe.status, 200);
  assert.ok(!afterDelMe.body.data.messages.some((m) => m._id === m1.body.data.message._id));

  // delete for everyone (sender only)
  const delEveryoneForbidden = await request(app)
    .delete(`/api/messages/${m2.body.data.message._id}?mode=everyone`)
    .set('Authorization', `Bearer ${b.token}`);
  assert.equal(delEveryoneForbidden.status, 403);

  const delEveryone = await request(app)
    .delete(`/api/messages/${m2.body.data.message._id}?mode=everyone`)
    .set('Authorization', `Bearer ${a.token}`);
  assert.equal(delEveryone.status, 200);
  assert.equal(delEveryone.body.data.result.isDeletedForEveryone, true);
});

test('Message reactions persist, deduplicate per user, support removal, and enforce membership', async () => {
  const a = await register('ReactionSender');
  const b = await register('ReactionMember');
  const outsider = await register('ReactionOutsider');
  const conversation = await request(app)
    .post('/api/conversations/direct')
    .set('Authorization', `Bearer ${a.token}`)
    .send({ participantId: b.user._id });
  const conversationId = conversation.body.data.conversation._id;
  const sent = await request(app)
    .post(`/api/conversations/${conversationId}/messages`)
    .set('Authorization', `Bearer ${a.token}`)
    .send({ text: 'Many emojis: 🥹✨🔥❤️' });
  assert.equal(sent.status, 201);
  assert.equal(sent.body.data.message.text, 'Many emojis: 🥹✨🔥❤️');
  const messageId = sent.body.data.message._id;
  const reactionUrl = `/api/messages/${messageId}/reactions`;
  const react = (token, action, emoji = '❤️') => request(app)
    .put(reactionUrl)
    .set('Authorization', `Bearer ${token}`)
    .send({ action, emoji });

  const addedA = await react(a.token, 'add');
  assert.equal(addedA.status, 200);
  assert.equal(addedA.body.data.reactions.length, 1);
  assert.equal(addedA.body.data.reactions[0].user._id, a.user._id);

  const duplicateA = await react(a.token, 'add');
  assert.equal(duplicateA.status, 200);
  assert.equal(duplicateA.body.data.reactions.length, 1);

  const addedB = await react(b.token, 'add');
  assert.equal(addedB.status, 200);
  assert.equal(addedB.body.data.reactions.length, 2);

  const denied = await react(outsider.token, 'add', '😂');
  assert.equal(denied.status, 403);
  const invalid = await react(a.token, 'add', '🧁');
  assert.equal(invalid.status, 400);

  const removedA = await react(a.token, 'remove');
  assert.equal(removedA.status, 200);
  assert.equal(removedA.body.data.reactions.length, 1);
  assert.equal(removedA.body.data.reactions[0].user._id, b.user._id);

  const history = await request(app)
    .get(`/api/conversations/${conversationId}/messages?limit=10`)
    .set('Authorization', `Bearer ${b.token}`);
  assert.equal(history.status, 200);
  const persisted = history.body.data.messages.find(message => message._id === messageId);
  assert.equal(persisted.reactions.length, 1);
  assert.equal(persisted.reactions[0].emoji, '❤️');
  assert.equal(persisted.reactions[0].user._id, b.user._id);
});
