import { Schema, model, Document, Types } from 'mongoose';
import type { AudioStatus } from '../types/audio.types';

export interface IAudioJobDocument extends Omit<Document, 'model'> {
  _id: Types.ObjectId;
  userId: Types.ObjectId;
  identifier: string;
  text: string;
  provider: string;
  voiceId: string;
  emotion?: string;
  speed: number;
  model: string;
  status: AudioStatus;
  audioUrl?: string;
  tokenCost: number;
  bullJobId?: string;
  errorMessage?: string;
  progress: number;
  completedAt?: Date;
  createdAt: Date;
  updatedAt: Date;
}

const AudioJobSchema = new Schema<IAudioJobDocument>(
  {
    userId:       { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    identifier:   { type: String, required: true, index: true },
    text:         { type: String, required: true, maxlength: 5000 },
    provider:     { type: String, required: true },
    voiceId:      { type: String, required: true },
    emotion:      { type: String },
    speed:        { type: Number, default: 1.0, min: 0.25, max: 4.0 },
    model:        { type: String, required: true },
    status:       { type: String, enum: ['queued', 'processing', 'done', 'failed'], default: 'queued', index: true },
    audioUrl:     { type: String },
    tokenCost:    { type: Number, required: true, min: 0 },
    bullJobId:    { type: String },
    errorMessage: { type: String },
    progress:     { type: Number, default: 0, min: 0, max: 100 },
    completedAt:  { type: Date },
  },
  { timestamps: true },
);

AudioJobSchema.index({ userId: 1, createdAt: -1 });
AudioJobSchema.index({ identifier: 1 }, { unique: true });

export default model<IAudioJobDocument>('AudioJob', AudioJobSchema);
