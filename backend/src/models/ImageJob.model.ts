import mongoose, { Schema, Document, Model, Types } from 'mongoose';

export interface IImageJob {
  userId: Types.ObjectId;
  identifier: string;
  status: 'queued' | 'processing' | 'done' | 'failed' | 'cancelled';
  jobType: 'text2image' | 'style-transfer';
  prompt: string;
  enhancedPrompt: string | null;
  model: string;
  style: string;
  width: number;
  height: number;
  format: 'png' | 'jpeg' | 'webp';
  steps: number;
  cfgScale: number;
  seed: number | null;
  imageUrl: string | null;
  referenceImageUrl: string | null;
  styleStrength: number | null;
  tokenCost: number;
  errorMessage: string | null;
  progress: number;
  bullJobId: string;
  storyId: Types.ObjectId | null;
  sceneIndex: number | null;
  completedAt: Date | null;
  createdAt: Date;
}

// @ts-expect-error IImageJob.model (string) conflicts with Document.model (method) - known Mongoose limitation
export interface IImageJobDocument extends IImageJob, Document {}

const ImageJobSchema = new Schema<IImageJobDocument>(
  {
    userId: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    status: {
      type: String,
      enum: ['queued', 'processing', 'done', 'failed', 'cancelled'],
      default: 'queued',
    },
    jobType: {
      type: String,
      enum: ['text2image', 'style-transfer'],
      required: true,
    },
    identifier: { type: String, unique: true, sparse: true, index: true },
    prompt: { type: String, required: true },
    enhancedPrompt: { type: String, default: null },
    model: { type: String, required: true },
    style: { type: String },
    width: { type: Number },
    height: { type: Number },
    format: {
      type: String,
      enum: ['png', 'jpeg', 'webp'],
    },
    steps: { type: Number },
    cfgScale: { type: Number },
    seed: { type: Number, default: null },
    imageUrl: { type: String, default: null },
    referenceImageUrl: { type: String, default: null },
    styleStrength: { type: Number, default: null },
    tokenCost: { type: Number, required: true },
    errorMessage: { type: String, default: null },
    progress: { type: Number, default: 0 },
    bullJobId: { type: String },
    storyId: { type: Schema.Types.ObjectId, default: null },
    sceneIndex: { type: Number, default: null },
    completedAt: { type: Date, default: null },
  },
  {
    timestamps: { createdAt: true, updatedAt: false },
    collection: 'image_jobs',
  },
);

const ImageJob: Model<IImageJobDocument> = mongoose.model<IImageJobDocument>('ImageJob', ImageJobSchema);

export default ImageJob;
