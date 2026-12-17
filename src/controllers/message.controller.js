import { z } from 'zod';
import { asyncHandler } from '../utils/asyncHandler.js';
import { sendSuccess } from '../utils/response.js';
import { validate, objectIdSchema } from '../middleware/validate.js';
import * as messageService from '../services/message.service.js';

export const conversationIdParamSchema = {
  params: z.object({ conversationId: objectIdSchema }),
};

export const messageIdParamSchema = {
  params: z.object({ messageId: objectIdSchema }),
};

export const sendMessageSchema = {
  params: z.object({ conversationId: objectIdSchema }),
  body: z.object({
    text: z.string().trim().min(1).max(4000),
  }),
};

export const listMessagesSchema = {
  params: z.object({ conversationId: objectIdSchema }),
  query: z.object({
    limit: z.coerce.number().int().min(1).max(100).optional().default(20),
    cursor: z.string().datetime().optional(),
    page: z.coerce.number().int().min(1).optional(),
  }),
};

export const deleteMessageSchema = {
  params: z.object({ messageId: objectIdSchema }),
  query: z.object({
    mode: z.enum(['me', 'everyone']).optional().default('me'),
  }),
};

export const setReactionSchema = {
  params: z.object({ messageId: objectIdSchema }),
  body: z.object({
    emoji: z.enum(messageService.REACTION_EMOJIS),
    action: z.enum(['add', 'remove']),
  }),
};

export const sendMessage = [
  validate(sendMessageSchema),
  asyncHandler(async (req, res) => {
    const message = await messageService.createMessage({
      conversationId: req.params.conversationId,
      senderId: req.user._id,
      text: req.body.text,
    });

    // Emit real-time event if socket server is available.
    const io = req.app.get('io');
    if (io) {
      io.to(`conversation:${req.params.conversationId}`).emit('message:new', {
        conversationId: req.params.conversationId,
        message,
      });
      // Also notify participants' personal rooms for conversation list updates.
      io.to(`conversation:${req.params.conversationId}`).emit('conversation:updated', {
        conversationId: req.params.conversationId,
        lastMessage: message,
      });
    }

    return sendSuccess(res, {
      statusCode: 201,
      message: 'Message sent',
      data: { message },
    });
  }),
];

export const listMessages = [
  validate(listMessagesSchema),
  asyncHandler(async (req, res) => {
    const result = await messageService.getConversationMessages({
      conversationId: req.params.conversationId,
      userId: req.user._id,
      limit: req.query.limit,
      cursor: req.query.cursor,
      page: req.query.page,
    });
    return sendSuccess(res, {
      message: 'Messages fetched',
      data: { messages: result.messages },
      meta: result.pageInfo,
    });
  }),
];

export const markRead = [
  validate(conversationIdParamSchema),
  asyncHandler(async (req, res) => {
    const result = await messageService.markConversationRead({
      conversationId: req.params.conversationId,
      userId: req.user._id,
    });

    const io = req.app.get('io');
    if (io) {
      io.to(`conversation:${req.params.conversationId}`).emit('message:read', result);
    }

    return sendSuccess(res, { message: 'Conversation marked as read', data: result });
  }),
];

export const deleteMessage = [
  validate(deleteMessageSchema),
  asyncHandler(async (req, res) => {
    const result = await messageService.deleteMessageForUser({
      messageId: req.params.messageId,
      userId: req.user._id,
      mode: req.query.mode,
    });

    const io = req.app.get('io');
    if (io && req.query.mode === 'everyone' && result?._id) {
      // result is the populated message in "everyone" mode
      io.to(`conversation:${String(result.conversation?._id || result.conversation)}`).emit('message:deleted', {
        messageId: String(result._id),
        conversationId: String(result.conversation?._id || result.conversation),
        mode: 'everyone',
        message: result,
      });
    }

    return sendSuccess(res, { message: 'Message deleted', data: { result } });
  }),
];

export const setReaction = [
  validate(setReactionSchema),
  asyncHandler(async (req, res) => {
    const result = await messageService.setMessageReaction({
      messageId: req.params.messageId,
      userId: req.user._id,
      emoji: req.body.emoji,
      action: req.body.action,
    });
    const conversationId = String(result.message.conversation?._id || result.message.conversation);
    const data = {
      messageId: String(result.message._id),
      conversationId,
      reactions: result.message.reactions,
      emoji: req.body.emoji,
      action: result.action,
      userId: String(req.user._id),
    };
    const io = req.app.get('io');
    if (io) io.to(`conversation:${conversationId}`).emit('message:reaction:updated', data);
    return sendSuccess(res, { message: 'Reaction updated', data });
  }),
];
