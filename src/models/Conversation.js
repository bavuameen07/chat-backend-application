import mongoose from 'mongoose';

const conversationSchema = new mongoose.Schema(
  {
    type: {
      type: String,
      enum: ['direct', 'group'],
      required: true,
    },
    name: {
      type: String,
      trim: true,
      maxlength: 80,
      default: '',
    },
    avatarUrl: {
      type: String,
      trim: true,
      default: '',
    },
    participants: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true,
      },
    ],
    admins: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
      },
    ],
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    lastMessage: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Message',
      default: null,
    },
    lastMessageAt: {
      type: Date,
      default: null,
    },
    // Used to prevent duplicate direct conversations. Stored as sorted "id:id".
    participantsKey: {
      type: String,
      default: null,
    },
  },
  {
    timestamps: true,
    toJSON: {
      transform(_doc, ret) {
        delete ret.__v;
        return ret;
      },
    },
  }
);

conversationSchema.index({ participants: 1, updatedAt: -1 });
conversationSchema.index({ lastMessageAt: -1 });
conversationSchema.index(
  { participantsKey: 1 },
  {
    unique: true,
    partialFilterExpression: { type: 'direct', participantsKey: { $type: 'string' } },
  }
);

conversationSchema.pre('validate', function normalize(next) {
  if (this.type === 'direct') {
    if (!Array.isArray(this.participants) || this.participants.length !== 2) {
      return next(new Error('Direct conversation must have exactly 2 participants'));
    }
    const [a, b] = this.participants.map((p) => String(p)).sort();
    if (a === b) {
      return next(new Error('Direct conversation participants must be different users'));
    }
    this.participantsKey = `${a}:${b}`;
    this.name = '';
    this.admins = [];
  }

  if (this.type === 'group') {
    if (!this.name || !this.name.trim()) {
      return next(new Error('Group conversation name is required'));
    }
    if (!Array.isArray(this.participants) || this.participants.length < 2) {
      return next(new Error('Group conversation must have at least 2 participants'));
    }
    const unique = new Set(this.participants.map((p) => String(p)));
    if (unique.size !== this.participants.length) {
      return next(new Error('Group participants must be unique'));
    }
    if (!this.admins || this.admins.length === 0) {
      this.admins = [this.createdBy];
    }
    // Ensure creator is a participant/admin.
    const creatorId = String(this.createdBy);
    if (!unique.has(creatorId)) {
      this.participants.push(this.createdBy);
    }
    const adminSet = new Set((this.admins || []).map((a) => String(a)));
    if (!adminSet.has(creatorId)) this.admins.push(this.createdBy);
    this.participantsKey = null;
  }

  next();
});

export const Conversation = mongoose.model('Conversation', conversationSchema);
