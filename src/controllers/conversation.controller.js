import { z } from 'zod';
import { asyncHandler } from '../utils/asyncHandler.js';
import { sendSuccess } from '../utils/response.js';
import { validate, objectIdSchema } from '../middleware/validate.js';
import * as conversationService from '../services/conversation.service.js';

export const createDirectSchema = {
  body: z.object({
    participantId: objectIdSchema,
  }),
};

export const createGroupSchema = {
  body: z.object({
    name: z.string().trim().min(2).max(80),
    participantIds: z.array(objectIdSchema).min(1),
    avatarUrl: z.string().trim().url().max(500).optional().or(z.literal('')),
  }),
};

export const conversationIdParamSchema = {
  params: z.object({
    conversationId: objectIdSchema,
  }),
};

export const memberParamSchema = {
  params: z.object({
    conversationId: objectIdSchema,
    memberId: objectIdSchema,
  }),
};

export const updateGroupSchema = {
  params: z.object({ conversationId: objectIdSchema }),
  body: z
    .object({
      name: z.string().trim().min(2).max(80).optional(),
      avatarUrl: z.string().trim().url().max(500).optional().or(z.literal('')),
    })
    .refine((data) => data.name !== undefined || data.avatarUrl !== undefined, {
      message: 'At least one field must be provided',
    }),
};

export const createDirectConversation = [
  validate(createDirectSchema),
  asyncHandler(async (req, res) => {
    const conversation = await conversationService.createDirectConversation({
      userId: req.user._id,
      participantId: req.body.participantId,
    });
    return sendSuccess(res, {
      statusCode: 201,
      message: 'Direct conversation ready',
      data: { conversation },
    });
  }),
];

export const createGroupConversation = [
  validate(createGroupSchema),
  asyncHandler(async (req, res) => {
    const conversation = await conversationService.createGroupConversation({
      userId: req.user._id,
      name: req.body.name,
      participantIds: req.body.participantIds,
      avatarUrl: req.body.avatarUrl || '',
    });
    return sendSuccess(res, {
      statusCode: 201,
      message: 'Group conversation created',
      data: { conversation },
    });
  }),
];

export const listMyConversations = asyncHandler(async (req, res) => {
  const conversations = await conversationService.listConversationsForUser(req.user._id);
  return sendSuccess(res, { message: 'Conversations fetched', data: { conversations } });
});

export const getConversation = [
  validate(conversationIdParamSchema),
  asyncHandler(async (req, res) => {
    const conversation = await conversationService.getConversationByIdForUser(req.params.conversationId, req.user._id);
    return sendSuccess(res, { message: 'Conversation fetched', data: { conversation } });
  }),
];

export const addMember = [
  validate({ params: memberParamSchema.params }),
  asyncHandler(async (req, res) => {
    const conversation = await conversationService.addGroupMember({
      conversationId: req.params.conversationId,
      userId: req.user._id,
      memberId: req.params.memberId,
    });
    return sendSuccess(res, { message: 'Member added', data: { conversation } });
  }),
];

export const removeMember = [
  validate({ params: memberParamSchema.params }),
  asyncHandler(async (req, res) => {
    const conversation = await conversationService.removeGroupMember({
      conversationId: req.params.conversationId,
      userId: req.user._id,
      memberId: req.params.memberId,
    });
    return sendSuccess(res, { message: 'Member removed', data: { conversation } });
  }),
];

export const updateGroup = [
  validate(updateGroupSchema),
  asyncHandler(async (req, res) => {
    const conversation = await conversationService.updateGroupConversation({
      conversationId: req.params.conversationId,
      userId: req.user._id,
      name: req.body.name,
      avatarUrl: req.body.avatarUrl,
    });
    return sendSuccess(res, { message: 'Group updated', data: { conversation } });
  }),
];

export const leaveGroup = [
  validate(conversationIdParamSchema),
  asyncHandler(async (req, res) => {
    const result = await conversationService.leaveGroupConversation({
      conversationId: req.params.conversationId,
      userId: req.user._id,
    });
    return sendSuccess(res, { message: 'Left group', data: result });
  }),
];
