import mongoose, { Schema, Document, Model } from 'mongoose';

export type StoryVideoStatus = 'queued' | 'processing' | 'done' | 'failed' | 'cancelled';

export interface IStoryVideoDocument extends Document {
  _id: mongoose.Types.ObjectId;
  userId: mongoose.Types.ObjectId;
  storyId: mongoose.Types.ObjectId;
  identifier: string;
  transition: string;
  transitionDuration: number;
  sceneCount: number;
  status: StoryVideoStatus;
  videoUrl?: string;
  progress: number;
  errorMessage?: string;
  bullJobId?: string;
  completedAt?: Date;
  createdAt: Date;
  updatedAt: Date;
}

const StoryVideoSchema = new Schema<IStoryVideoDocument>(
  {
    userId:             { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    storyId:            { type: Schema.Types.ObjectId, ref: 'Story', required: true, index: true },
    identifier:         { type: String, unique: true, sparse: true, index: true },
    transition:         { type: String, default: 'fade' },
    transitionDuration: { type: Number, default: 1 },
    sceneCount:         { type: Number, required: true },
    status:             { type: String, enum: ['queued', 'processing', 'done', 'failed', 'cancelled'], default: 'queued' },
    videoUrl:           { type: String },
    progress:           { type: Number, default: 0 },
    errorMessage:       { type: String },
    bullJobId:          { type: String },
    completedAt:        { type: Date },
  },
  { timestamps: true, collection: 'story_videos' },
);

const StoryVideo: Model<IStoryVideoDocument> = mongoose.model<IStoryVideoDocument>(
  'StoryVideo',
  StoryVideoSchema,
);

export default StoryVideo;
