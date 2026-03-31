import mongoose, { Schema, Document, Model, Types } from 'mongoose';

export interface IScene {
  sceneIndex: number;
  title: string;
  description: string;
  imagePrompt: string;
  imageJobId: Types.ObjectId | null;
  imageUrl: string | null;
  status: 'pending' | 'generating' | 'done' | 'failed';
}

export interface IStory {
  userId: Types.ObjectId;
  title: string;
  rawText: string;
  scenes: IScene[];
  createdAt: Date;
  updatedAt: Date;
}

export interface IStoryDocument extends IStory, Document {}

const SceneSchema = new Schema<IScene>(
  {
    sceneIndex: { type: Number, required: true },
    title: { type: String, required: true },
    description: { type: String, required: true },
    imagePrompt: { type: String, required: true },
    imageJobId: { type: Schema.Types.ObjectId, default: null },
    imageUrl: { type: String, default: null },
    status: {
      type: String,
      enum: ['pending', 'generating', 'done', 'failed'],
      default: 'pending',
    },
  },
  { _id: false },
);

const StorySchema = new Schema<IStoryDocument>(
  {
    userId: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    title: { type: String, required: true },
    rawText: { type: String, required: true },
    scenes: { type: [SceneSchema], default: [] },
  },
  {
    timestamps: true,
    collection: 'stories',
  },
);

const Story: Model<IStoryDocument> = mongoose.model<IStoryDocument>('Story', StorySchema);

export default Story;
