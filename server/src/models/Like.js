import mongoose from 'mongoose';

const likeSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    article: { type: mongoose.Schema.Types.ObjectId, ref: 'Article', required: true },
    createdAt: { type: Date, default: Date.now },
  },
  { versionKey: false }
);

likeSchema.index({ user: 1, article: 1 }, { unique: true });

export const Like = mongoose.model('Like', likeSchema);
