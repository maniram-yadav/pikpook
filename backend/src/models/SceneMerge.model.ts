import { Schema, model, Document, Types } from 'mongoose';
import type { VideoEffect } from '../services/ffmpeg.service';

export type MergeStatus = 'queued' | 'processing' | 'done' | 'failed' | 'cancelled';

export interface ISceneMergeDocument extends Document {
  _id: Types.ObjectId;
  userId: Types.ObjectId;
  storyId: Types.ObjectId;
  identifier: string;
  sceneIndex: number;
  imageUrl: string;    // raw S3 URL (not signed)
  audioUrl: string;    // raw S3 URL (not signed)
  effect: VideoEffect;
  status: MergeStatus;
  videoUrl?: string;   // raw S3 URL after completion
  progress: number;
  errorMessage?: string;
  bullJobId?: string;
  completedAt?: Date;
  createdAt: Date;
  updatedAt: Date;
}

const SceneMergeSchema = new Schema<ISceneMergeDocument>(
  {
    userId:       { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    storyId:      { type: Schema.Types.ObjectId, ref: 'Story', required: true, index: true },
    identifier:   { type: String, unique: true, sparse: true, index: true },
    sceneIndex:   { type: Number, required: true },
    imageUrl:     { type: String, required: true },
    audioUrl:     { type: String, required: true },
    effect:       { type: String, default: 'ken-burns' },
    status:       { type: String, enum: ['queued', 'processing', 'done', 'failed', 'cancelled'], default: 'queued', index: true },
    videoUrl:     { type: String },
    progress:     { type: Number, default: 0, min: 0, max: 100 },
    errorMessage: { type: String },
    bullJobId:    { type: String },
    completedAt:  { type: Date },
  },
  { timestamps: true },
);

export default model<ISceneMergeDocument>('SceneMerge', SceneMergeSchema);
