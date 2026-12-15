import { AppError } from '../utils/AppError.js';
import { Conversation } from '../models/Conversation.js';
import { User } from '../models/User.js';
import { isValidObjectId, sameId } from '../utils/objectId.js';

const populateConversation = (query) =>
  query
    .populate('participants', 'name email avatarUrl isOnline lastSeen bio')
    .populate('admins', 'name email avatarUrl')
    .populate('createdBy', 'name email avatarUrl')
    .populate({
      path: 'lastMessage',
      populate: { path: 'sender', select: 'name email avatarUrl' },
    });

export const assertConversationMember = async (conversationId, userId) => {
  if (!isValidObjectId(conversationId)) {
    throw new AppError('Invalid conversation id', 400, undefined, 'INVALID_ID');
  }
  const conversation = await Conversation.findById(conversationId);
  if (!conversation) {
    throw new AppError('Conversation not found', 404, undefined, 'CONVERSATION_NOT_FOUND');
  }
  const isMember = conversation.participants.some((p) => sameId(p, userId));
  if (!isMember) {
    throw new AppError('You do not have access to this conversation', 403, undefined, 'FORBIDDEN');
  }
  return conversation;
};

export const getConversationByIdForUser = async (conversationId, userId) => {
  await assertConversationMember(conversationId, userId);
  const convo = await populateConversation(Conversation.findById(conversationId));
  return convo;
};

export const listConversationsForUser = async (userId) => {
  const convos = await populateConversation(
    Conversation.find({ participants: userId }).sort({ lastMessageAt: -1, updatedAt: -1 })
  );
  return convos;
};

export const createDirectConversation = async ({ userId, participantId }) => {
  if (!isValidObjectId(participantId)) {
    throw new AppError('Invalid participant id', 400, undefined, 'INVALID_ID');
  }
  if (sameId(userId, participantId)) {
    throw new AppError('Cannot create a direct conversation with yourself', 400, undefined, 'INVALID_PARTICIPANT');
  }

  const other = await User.findById(participantId);
  if (!other) {
    throw new AppError('Participant user not found', 404, undefined, 'USER_NOT_FOUND');
  }

  const [a, b] = [String(userId), String(participantId)].sort();
  const participantsKey = `${a}:${b}`;

  // Idempotent: return existing direct conversation if it exists.
  let convo = await Conversation.findOne({ type: 'direct', participantsKey });
  if (!convo) {
    try {
      convo = await Conversation.create({
        type: 'direct',
        participants: [userId, participantId],
        createdBy: userId,
      });
    } catch (err) {
      // Handle race condition on unique participantsKey
      if (err?.code === 11000) {
        convo = await Conversation.findOne({ type: 'direct', participantsKey });
      } else {
        throw err;
      }
    }
  }

  return getConversationByIdForUser(convo._id, userId);
};

export const createGroupConversation = async ({ userId, name, participantIds = [], avatarUrl = '' }) => {
  const uniqueIds = Array.from(new Set([String(userId), ...participantIds.map(String)]));

  if (uniqueIds.length < 2) {
    throw new AppError('Group conversation must include at least 2 unique participants', 400, undefined, 'INVALID_PARTICIPANTS');
  }
  for (const id of uniqueIds) {
    if (!isValidObjectId(id)) {
      throw new AppError('One or more participant ids are invalid', 400, undefined, 'INVALID_ID');
    }
  }

  const count = await User.countDocuments({ _id: { $in: uniqueIds } });
  if (count !== uniqueIds.length) {
    throw new AppError('One or more participants do not exist', 400, undefined, 'USER_NOT_FOUND');
  }

  const convo = await Conversation.create({
    type: 'group',
    name: name.trim(),
    avatarUrl,
    participants: uniqueIds,
    admins: [userId],
    createdBy: userId,
  });

  return getConversationByIdForUser(convo._id, userId);
};

const assertGroupAdmin = (conversation, userId) => {
  if (conversation.type !== 'group') {
    throw new AppError('This action is only allowed for group conversations', 400, undefined, 'NOT_GROUP_CONVERSATION');
  }
  const isAdmin = (conversation.admins || []).some((a) => sameId(a, userId));
  if (!isAdmin) {
    throw new AppError('Only group admins can perform this action', 403, undefined, 'ADMIN_REQUIRED');
  }
};

export const addGroupMember = async ({ conversationId, userId, memberId }) => {
  if (!isValidObjectId(memberId)) throw new AppError('Invalid member id', 400, undefined, 'INVALID_ID');
  const conversation = await assertConversationMember(conversationId, userId);
  assertGroupAdmin(conversation, userId);

  const member = await User.findById(memberId);
  if (!member) throw new AppError('User to add was not found', 404, undefined, 'USER_NOT_FOUND');

  const exists = conversation.participants.some((p) => sameId(p, memberId));
  if (exists) {
    return getConversationByIdForUser(conversationId, userId);
  }

  conversation.participants.push(memberId);
  await conversation.save();
  return getConversationByIdForUser(conversationId, userId);
};

export const removeGroupMember = async ({ conversationId, userId, memberId }) => {
  if (!isValidObjectId(memberId)) throw new AppError('Invalid member id', 400, undefined, 'INVALID_ID');
  const conversation = await assertConversationMember(conversationId, userId);
  assertGroupAdmin(conversation, userId);

  if (sameId(memberId, conversation.createdBy) && !sameId(userId, conversation.createdBy)) {
    throw new AppError('Only the group creator can remove the creator', 403, undefined, 'FORBIDDEN');
  }

  const before = conversation.participants.length;
  conversation.participants = conversation.participants.filter((p) => !sameId(p, memberId));
  conversation.admins = (conversation.admins || []).filter((a) => !sameId(a, memberId));

  if (conversation.participants.length === before) {
    throw new AppError('User is not a member of this group', 404, undefined, 'MEMBER_NOT_FOUND');
  }

  if (conversation.participants.length < 2) {
    throw new AppError('Group conversation must have at least 2 participants', 400, undefined, 'INVALID_PARTICIPANTS');
  }

  // Ensure at least one admin remains.
  if (!conversation.admins.length) {
    conversation.admins = [conversation.participants[0]];
  }

  await conversation.save();
  return getConversationByIdForUser(conversationId, userId);
};

export const updateGroupConversation = async ({ conversationId, userId, name, avatarUrl }) => {
  const conversation = await assertConversationMember(conversationId, userId);
  assertGroupAdmin(conversation, userId);

  if (name !== undefined) conversation.name = name.trim();
  if (avatarUrl !== undefined) conversation.avatarUrl = avatarUrl;
  await conversation.save();
  return getConversationByIdForUser(conversationId, userId);
};

export const leaveGroupConversation = async ({ conversationId, userId }) => {
  const conversation = await assertConversationMember(conversationId, userId);
  if (conversation.type !== 'group') {
    throw new AppError('Only group conversations can be left', 400, undefined, 'NOT_GROUP_CONVERSATION');
  }

  conversation.participants = conversation.participants.filter((p) => !sameId(p, userId));
  conversation.admins = (conversation.admins || []).filter((a) => !sameId(a, userId));

  if (conversation.participants.length === 0) {
    await Conversation.deleteOne({ _id: conversation._id });
    return { deleted: true };
  }

  if (!conversation.admins.length) {
    conversation.admins = [conversation.participants[0]];
  }

  await conversation.save();
  return { deleted: false, conversation: await getConversationByIdForUser(conversationId, conversation.admins[0]) };
};
