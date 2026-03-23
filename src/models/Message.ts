import mongoose, { Schema, Document } from 'mongoose';

export interface IMessage extends Document {
  content: string;
  author: mongoose.Types.ObjectId;
  authorName: string;
  channel: string;
  createdAt: Date;
}

const MessageSchema = new Schema<IMessage>({
  content:    { type: String, required: true, maxlength: 2000 },
  author:     { type: Schema.Types.ObjectId, ref: 'User', required: true },
  authorName: { type: String, required: true },
  channel:    { type: String, required: true, default: 'general' },
}, { timestamps: true });

export default mongoose.model<IMessage>('Message', MessageSchema);