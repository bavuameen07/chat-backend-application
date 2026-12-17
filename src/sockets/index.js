import { Conversation } from '../models/Conversation.js';
import { sameId } from '../utils/objectId.js';
import { setPresence } from '../services/auth.service.js';
import * as messageService from '../services/message.service.js';

const onlineCounts = new Map(); // userId -> active socket count

const emitSocketError = (socket, event, err) => {
  socket.emit(event, {
    success: false,
    message: err?.message || 'Something went wrong',
    code: err?.code || 'SOCKET_ERROR',
    ...(err?.details ? { details: err.details } : {}),
  });
};

const ensureMembership = async (conversationId, userId) => {
  const convo = await Conversation.findById(conversationId).select('_id participants');
  if (!convo) {
    const error = new Error('Conversation not found');
    error.code = 'CONVERSATION_NOT_FOUND';
    throw error;
  }
  const isMember = (convo.participants || []).some((p) => sameId(p, userId));
  if (!isMember) {
    const error = new Error('You do not have access to this conversation');
    error.code = 'FORBIDDEN';
    throw error;
  }
  return convo;
};

export const registerSocketHandlers = (io) => {
  io.on('connection', async (socket) => {
    const user = socket.data.user;
    const userId = String(user._id);

    socket.join(`user:${userId}`);

    const prev = onlineCounts.get(userId) || 0;
    onlineCounts.set(userId, prev + 1);

    if (prev === 0) {
      try {
        const updated = await setPresence(userId, { isOnline: true, lastSeen: new Date() });
        io.emit('user:presence', {
          userId,
          isOnline: true,
          lastSeen: updated.lastSeen,
        });
      } catch (err) {
        console.error('Presence update (online) failed:', err.message);
      }
    }

    // Send a small welcome payload
    socket.emit('socket:ready', { userId, socketId: socket.id });

    socket.on('conversation:join', async (payload = {}, ack) => {
      try {
        const conversationId = String(payload.conversationId || '');
        if (!conversationId) throw Object.assign(new Error('conversationId is required'), { code: 'VALIDATION_ERROR' });
        await ensureMembership(conversationId, userId);
        await socket.join(`conversation:${conversationId}`);
        const res = { success: true, conversationId };
        socket.emit('conversation:joined', res);
        if (typeof ack === 'function') ack(res);
      } catch (err) {
        emitSocketError(socket, 'conversation:error', err);
        if (typeof ack === 'function') ack({ success: false, message: err.message, code: err.code });
      }
    });

    socket.on('conversation:leave', async (payload = {}, ack) => {
      try {
        const conversationId = String(payload.conversationId || '');
        if (!conversationId) throw Object.assign(new Error('conversationId is required'), { code: 'VALIDATION_ERROR' });
        await socket.leave(`conversation:${conversationId}`);
        const res = { success: true, conversationId };
        socket.emit('conversation:left', res);
        if (typeof ack === 'function') ack(res);
      } catch (err) {
        emitSocketError(socket, 'conversation:error', err);
        if (typeof ack === 'function') ack({ success: false, message: err.message, code: err.code });
      }
    });

    // Message send via socket (uses same service as REST)
    socket.on('message:send', async (payload = {}, ack) => {
      try {
        const conversationId = String(payload.conversationId || '');
        const text = typeof payload.text === 'string' ? payload.text : '';
        const clientMessageId = payload.clientMessageId ? String(payload.clientMessageId) : undefined;

        if (!conversationId) throw Object.assign(new Error('conversationId is required'), { code: 'VALIDATION_ERROR' });
        if (!text.trim()) throw Object.assign(new Error('Message text is required'), { code: 'VALIDATION_ERROR' });

        // Ensure sender is member before creating (service also checks)
        await ensureMembership(conversationId, userId);

        const message = await messageService.createMessage({
          conversationId,
          senderId: userId,
          text,
        });

        const eventPayload = {
          conversationId,
          message,
          ...(clientMessageId ? { clientMessageId } : {}),
        };

        io.to(`conversation:${conversationId}`).emit('message:new', eventPayload);
        io.to(`conversation:${conversationId}`).emit('conversation:updated', {
          conversationId,
          lastMessage: message,
        });

        if (typeof ack === 'function') ack({ success: true, data: eventPayload });
      } catch (err) {
        emitSocketError(socket, 'message:error', err);
        if (typeof ack === 'function') ack({ success: false, message: err.message, code: err.code });
      }
    });

    const updateReaction = async (action, payload = {}, ack) => {
      try {
        const result = await messageService.setMessageReaction({
          messageId: String(payload.messageId || ''),
          userId,
          emoji: payload.emoji,
          action,
        });
        const conversationId = String(result.message.conversation?._id || result.message.conversation);
        const data = {
          messageId: String(result.message._id),
          conversationId,
          reactions: result.message.reactions,
          emoji: payload.emoji,
          action,
          userId,
        };
        io.to(`conversation:${conversationId}`).emit('message:reaction:updated', data);
        if (typeof ack === 'function') ack({ success: true, data });
      } catch (err) {
        emitSocketError(socket, 'message:error', err);
        if (typeof ack === 'function') ack({ success: false, message: err.message, code: err.code });
      }
    };

    socket.on('message:reaction:add', (payload = {}, ack) => updateReaction('add', payload, ack));
    socket.on('message:reaction:remove', (payload = {}, ack) => updateReaction('remove', payload, ack));

    socket.on('typing:start', async (payload = {}) => {
      try {
        const conversationId = String(payload.conversationId || '');
        if (!conversationId) return;
        await ensureMembership(conversationId, userId);
        socket.to(`conversation:${conversationId}`).emit('typing:start', {
          conversationId,
          user: { _id: userId, name: user.name },
        });
      } catch (err) {
        emitSocketError(socket, 'typing:error', err);
      }
    });

    socket.on('typing:stop', async (payload = {}) => {
      try {
        const conversationId = String(payload.conversationId || '');
        if (!conversationId) return;
        await ensureMembership(conversationId, userId);
        socket.to(`conversation:${conversationId}`).emit('typing:stop', {
          conversationId,
          user: { _id: userId, name: user.name },
        });
      } catch (err) {
        emitSocketError(socket, 'typing:error', err);
      }
    });

    socket.on('message:read', async (payload = {}, ack) => {
      try {
        const conversationId = String(payload.conversationId || '');
        if (!conversationId) throw Object.assign(new Error('conversationId is required'), { code: 'VALIDATION_ERROR' });
        await ensureMembership(conversationId, userId);

        const result = await messageService.markConversationRead({
          conversationId,
          userId,
        });

        io.to(`conversation:${conversationId}`).emit('message:read', result);
        if (typeof ack === 'function') ack({ success: true, data: result });
      } catch (err) {
        emitSocketError(socket, 'message:error', err);
        if (typeof ack === 'function') ack({ success: false, message: err.message, code: err.code });
      }
    });

    socket.on('disconnect', async () => {
      const current = onlineCounts.get(userId) || 1;
      const nextCount = Math.max(0, current - 1);
      if (nextCount === 0) {
        onlineCounts.delete(userId);
        try {
          const updated = await setPresence(userId, { isOnline: false, lastSeen: new Date() });
          io.emit('user:presence', {
            userId,
            isOnline: false,
            lastSeen: updated.lastSeen,
          });
        } catch (err) {
          console.error('Presence update (offline) failed:', err.message);
        }
      } else {
        onlineCounts.set(userId, nextCount);
      }
    });
  });
};
