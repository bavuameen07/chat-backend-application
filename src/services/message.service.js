import { AppError } from '../utils/AppError.js';
import { Conversation } from '../models/Conversation.js';
import { Message } from '../models/Message.js';
import { assertConversationMember } from './conversation.service.js';
import { isValidObjectId, sameId } from '../utils/objectId.js';

export const REACTION_EMOJIS = ['❤️', '😂', '😮', '😢', '🔥', '👍'];

const populateMessage = (query) =>
  query
    .populate('sender', 'name email avatarUrl')
    .populate('readBy.user', 'name email avatarUrl')
    .populate('reactions.user', 'name email avatarUrl');

export const createMessage = async ({ conversationId, senderId, text, type = 'text', attachments = [] }) => {
  const conversation = await assertConversationMember(conversationId, senderId);

  const cleanText = typeof text === 'string' ? text.trim() : '';
  if (!cleanText && (!attachments || attachments.length === 0)) {
    throw new AppError('Message text or attachment is required', 400, undefined, 'EMPTY_MESSAGE');
  }

  const now = new Date();
  const message = await Message.create({
    conversation: conversation._id,
    sender: senderId,
    type,
    text: cleanText,
    attachments,
    readBy: [{ user: senderId, readAt: now }],
  });

  conversation.lastMessage = message._id;
  conversation.lastMessageAt = message.createdAt || now;
  await conversation.save();

  return populateMessage(Message.findById(message._id));
};

export const getConversationMessages = async ({ conversationId, userId, limit = 20, cursor, page }) => {
  await assertConversationMember(conversationId, userId);

  const safeLimit = Math.min(Math.max(Number(limit) || 20, 1), 100);
  const filter = {
    conversation: conversationId,
    deletedFor: { $ne: userId },
  };

  // Cursor pagination (preferred): cursor is an ISO date representing "older than" cutoff.
  if (cursor) {
    const cursorDate = new Date(cursor);
    if (Number.isNaN(cursorDate.getTime())) {
      throw new AppError('Invalid cursor', 400, undefined, 'INVALID_CURSOR');
    }
    filter.createdAt = { $lt: cursorDate };
  }

  // If page is provided without cursor, do simple page-based pagination (page 1 = newest).
  const usePage = !cursor && page;
  const skip = usePage ? (Math.max(Number(page), 1) - 1) * safeLimit : 0;

  const docs = await populateMessage(
    Message.find(filter)
      .sort({ createdAt: -1, _id: -1 })
      .skip(skip)
      .limit(safeLimit + 1)
  );

  const hasMore = docs.length > safeLimit;
  const itemsDesc = hasMore ? docs.slice(0, safeLimit) : docs;
  const items = itemsDesc.slice().reverse(); // return oldest->newest for chat UI

  const nextCursor = hasMore ? itemsDesc[itemsDesc.length - 1].createdAt.toISOString() : null;

  return {
    messages: items,
    pageInfo: {
      limit: safeLimit,
      hasMore,
      nextCursor,
      ...(usePage ? { page: Math.max(Number(page), 1) } : {}),
    },
  };
};

export const markConversationRead = async ({ conversationId, userId }) => {
  await assertConversationMember(conversationId, userId);
  const now = new Date();

  // Mark messages not sent by user and not already read by user as read.
  const result = await Message.updateMany(
    {
      conversation: conversationId,
      sender: { $ne: userId },
      'readBy.user': { $ne: userId },
      deletedFor: { $ne: userId },
    },
    {
      $push: { readBy: { user: userId, readAt: now } },
    }
  );

  // Return ids of messages that are now read by this user? For simplicity, fetch recent affected messages is expensive.
  // We'll return a lightweight payload; socket layer can broadcast "read" event with conversationId/userId/readAt.
  return {
    conversationId,
    userId,
    readAt: now.toISOString(),
    modifiedCount: result.modifiedCount ?? result.nModified ?? 0,
  };
};

export const deleteMessageForUser = async ({ messageId, userId, mode = 'me' }) => {
  const message = await Message.findById(messageId);
  if (!message) throw new AppError('Message not found', 404, undefined, 'MESSAGE_NOT_FOUND');

  await assertConversationMember(message.conversation, userId);

  if (mode === 'everyone') {
    if (!sameId(message.sender, userId)) {
      throw new AppError('Only the sender can delete a message for everyone', 403, undefined, 'FORBIDDEN');
    }
    message.isDeletedForEveryone = true;
    message.text = '';
    message.attachments = [];
    message.deletedAt = new Date();
    await message.save();

    // If this was the last message, update conversation lastMessage pointer to latest non-deleted-for-everyone? (best-effort)
    const convo = await Conversation.findById(message.conversation);
    if (convo && sameId(convo.lastMessage, message._id)) {
      const replacement = await Message.findOne({
        conversation: convo._id,
        isDeletedForEveryone: false,
      }).sort({ createdAt: -1, _id: -1 });
      convo.lastMessage = replacement?._id || null;
      convo.lastMessageAt = replacement?.createdAt || null;
      await convo.save();
    }

    return populateMessage(Message.findById(message._id));
  }

  // Delete for me
  const already = (message.deletedFor || []).some((id) => sameId(id, userId));
  if (!already) {
    message.deletedFor.push(userId);
    await message.save();
  }
  return { deletedFor: String(userId), messageId: String(message._id) };
};

export const setMessageReaction = async ({ messageId, userId, emoji, action }) => {
  if (!isValidObjectId(messageId)) {
    throw new AppError('Invalid message id', 400, undefined, 'INVALID_ID');
  }
  if (!REACTION_EMOJIS.includes(emoji)) {
    throw new AppError('Unsupported reaction emoji', 400, undefined, 'INVALID_REACTION');
  }
  if (!['add', 'remove'].includes(action)) {
    throw new AppError('Reaction action must be add or remove', 400, undefined, 'INVALID_REACTION_ACTION');
  }

  const message = await Message.findById(messageId).select('conversation deletedFor isDeletedForEveryone');
  if (!message) throw new AppError('Message not found', 404, undefined, 'MESSAGE_NOT_FOUND');
  await assertConversationMember(message.conversation, userId);
  if (message.isDeletedForEveryone || (message.deletedFor || []).some(id => sameId(id, userId))) {
    throw new AppError('Message not found', 404, undefined, 'MESSAGE_NOT_FOUND');
  }

  const selector = action === 'add'
    ? { _id: message._id, reactions: { $not: { $elemMatch: { emoji, user: userId } } } }
    : { _id: message._id, reactions: { $elemMatch: { emoji, user: userId } } };
  const update = action === 'add'
    ? { $push: { reactions: { emoji, user: userId, createdAt: new Date() } } }
    : { $pull: { reactions: { emoji, user: userId } } };

  const result = await Message.updateOne(selector, update);
  const updatedMessage = await populateMessage(Message.findById(message._id));
  return {
    message: updatedMessage,
    action,
    changed: (result.modifiedCount ?? result.nModified ?? 0) > 0,
  };
};

export const getMessageByIdForUser = async ({ messageId, userId }) => {
  const message = await populateMessage(Message.findById(messageId));
  if (!message) throw new AppError('Message not found', 404, undefined, 'MESSAGE_NOT_FOUND');
  await assertConversationMember(message.conversation._id || message.conversation, userId);
  const isDeletedForUser = (message.deletedFor || []).some((id) => sameId(id, userId));
  if (isDeletedForUser) throw new AppError('Message not found', 404, undefined, 'MESSAGE_NOT_FOUND');
  return message;
};
