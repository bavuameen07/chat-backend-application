import mongoose from 'mongoose';

const readReceiptSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    readAt: {
      type: Date,
      default: Date.now,
    },
  },
  { _id: false }
);

const reactionSchema = new mongoose.Schema(
  {
    emoji: { type: String, required: true },
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    createdAt: { type: Date, default: Date.now },
  },
  { _id: false }
);

const messageSchema = new mongoose.Schema(
  {
    conversation: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Conversation',
      required: true,
      index: true,
    },
    sender: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    type: {
      type: String,
      enum: ['text', 'system'],
      default: 'text',
    },
    text: {
      type: String,
      trim: true,
      maxlength: 4000,
      default: '',
    },
    attachments: [
      {
        url: { type: String, trim: true },
        name: { type: String, trim: true },
        mimeType: { type: String, trim: true },
        size: { type: Number },
      },
    ],
    readBy: {
      type: [readReceiptSchema],
      default: [],
    },
    reactions: {
      type: [reactionSchema],
      default: [],
    },
    deletedFor: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
      },
    ],
    isDeletedForEveryone: {
      type: Boolean,
      default: false,
    },
    deletedAt: {
      type: Date,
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

messageSchema.index({ conversation: 1, createdAt: -1 });
messageSchema.index({ conversation: 1, _id: -1 });
messageSchema.index({ sender: 1, createdAt: -1 });

messageSchema.pre('validate', function validateContent(next) {
  const hasText = typeof this.text === 'string' && this.text.trim().length > 0;
  const hasAttachments = Array.isArray(this.attachments) && this.attachments.length > 0;
  if (!hasText && !hasAttachments && !this.isDeletedForEveryone) {
    return next(new Error('Message must contain text or an attachment'));
  }
  if (hasText) this.text = this.text.trim();
  next();
});

export const Message = mongoose.model('Message', messageSchema);
