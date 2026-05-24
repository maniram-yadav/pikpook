import mongoose, { Schema, Document, Model, Types } from 'mongoose';
import { VideoStatus, VideoJobType, TextOverlayPosition } from '../types/video.types';

export interface ITextOverlay {
  text: string;
  position: TextOverlayPosition;
  style: 'normal' | 'bold' | 'italic' | 'bold-italic';
  fontSize: number;
  color: string;
}

export interface IVideoJob {
  userId: Types.ObjectId;
  identifier: string;
  status: VideoStatus;
  jobType: VideoJobType;
  prompt: string;
  model: string;
  style: string | null;
  width: number;
  height: number;
  duration: number;
  fps: number;
  sourceImageUrl: string | null;
  videoUrl: string | null;
  textOverlay: ITextOverlay | null;
  tokenCost: number;
  errorMessage: string | null;
  progress: number;
  bullJobId: string;
  completedAt: Date | null;
  createdAt: Date;
}

export interface IVideoJobDocument extends IVideoJob, Omit<Document, 'model'> {}

const TextOverlaySchema = new Schema<ITextOverlay>(
  {
    text: { type: String, required: true },
    position: {
      type: String,
      enum: ['top-left','top-center','top-right','center-left','center','center-right','bottom-left','bottom-center','bottom-right'],
      required: true,
    },
    style: { type: String, enum: ['normal','bold','italic','bold-italic'], default: 'bold' },
    fontSize: { type: Number, default: 24 },
    color: { type: String, default: '#ffffff' },
  },
  { _id: false },
);

const VideoJobSchema = new Schema<IVideoJobDocument>(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    identifier: { type: String, required: true, unique: true, index: true },
    status: {
      type: String,
      enum: ['queued','processing','done','failed','cancelled'],
      default: 'queued',
    },
    jobType: { type: String, enum: ['text2video','image2video'], required: true },
    prompt: { type: String, required: true },
    model: { type: String, required: true },
    style: { type: String, default: null },
    width: { type: Number, default: 1280 },
    height: { type: Number, default: 720 },
    duration: { type: Number, required: true },
    fps: { type: Number, default: 24 },
    sourceImageUrl: { type: String, default: null },
    videoUrl: { type: String, default: null },
    textOverlay: { type: TextOverlaySchema, default: null },
    tokenCost: { type: Number, required: true },
    errorMessage: { type: String, default: null },
    progress: { type: Number, default: 0 },
    bullJobId: { type: String, default: '' },
    completedAt: { type: Date, default: null },
  },
  {
    timestamps: { createdAt: true, updatedAt: false },
    collection: 'video_jobs',
  },
);

const VideoJob: Model<IVideoJobDocument> = mongoose.model<IVideoJobDocument>('VideoJob', VideoJobSchema);

export default VideoJob;
