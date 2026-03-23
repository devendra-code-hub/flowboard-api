import mongoose, { Schema, Document } from 'mongoose';

export type TaskStatus = 'todo' | 'inprogress' | 'done';

export interface ITask extends Document {
  title: string;
  description: string;
  status: TaskStatus;
  assignee: string;
  priority: 'low' | 'medium' | 'high';
  createdBy: mongoose.Types.ObjectId;
  createdByName: string;
  createdAt: Date;
  updatedAt: Date;
}

const TaskSchema = new Schema<ITask>({
  title:         { type: String, required: true, maxlength: 200 },
  description:   { type: String, default: '', maxlength: 1000 },
  status:        { type: String, enum: ['todo','inprogress','done'], default: 'todo' },
  assignee:      { type: String, default: 'Unassigned' },
  priority:      { type: String, enum: ['low','medium','high'], default: 'medium' },
  createdBy:     { type: Schema.Types.ObjectId, ref: 'User', required: true },
  createdByName: { type: String, required: true },
}, { timestamps: true });

export default mongoose.model<ITask>('Task', TaskSchema);