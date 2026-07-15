import mongoose, { Schema, Document, Model, Types } from 'mongoose';

export interface IScene {
  sceneIndex: number;
  title: string;
  description: string;
  imagePrompt: string;
  imageJobId: Types.ObjectId | null;
  imageUrl: string | null;
  images: string[];
  status: 'pending' | 'generating' | 'done' | 'failed';
  audioJobId: Types.ObjectId | null;
  audioUrl: string | null;
  audioStatus: string | null;
  mergeJobId: string | null;
  mergeVideoUrl: string | null;
  mergeStatus: string | null;
}

export interface ICharacter {
  name: string;
  visualDescription: string;
}

export interface IImageConfig {
  model: string;
  style: string;
  width: number;
  height: number;
}

export interface IStory {
  userId: Types.ObjectId;
  title: string;
  rawText: string;
  scenes: IScene[];
  characters: ICharacter[];
  imageConfig: IImageConfig;
  storyVideoJobId: string | null;
  createdAt: Date;
  updatedAt: Date;
}

export interface IStoryDocument extends IStory, Document {}

const CharacterSchema = new Schema<ICharacter>(
  {
    name: { type: String, required: true },
    visualDescription: { type: String, required: true },
  },
  { _id: false },
);

const SceneSchema = new Schema<IScene>(
  {
    sceneIndex: { type: Number, required: true },
    title: { type: String, required: true },
    description: { type: String, required: true },
    imagePrompt: { type: String, required: true },
    imageJobId: { type: Schema.Types.ObjectId, default: null },
    imageUrl: { type: String, default: null },
    images: { type: [String], default: [] },
    status: {
      type: String,
      enum: ['pending', 'generating', 'done', 'failed'],
      default: 'pending',
    },
    audioJobId:    { type: Schema.Types.ObjectId, default: null },
    audioUrl:      { type: String, default: null },
    audioStatus:   { type: String, default: null },
    mergeJobId:    { type: String, default: null },
    mergeVideoUrl: { type: String, default: null },
    mergeStatus:   { type: String, default: null },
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
    characters: { type: [CharacterSchema], default: [] },
    storyVideoJobId: { type: String, default: null },
    imageConfig: {
      type: new Schema<IImageConfig>(
        {
          model: { type: String, default: 'openai/gpt-image-1' },
          style: { type: String, default: 'cinematic' },
          width: { type: Number, default: 1024 },
          height: { type: Number, default: 1024 },
        },
        { _id: false },
      ),
      default: () => ({ model: 'openai/gpt-image-1', style: 'cinematic', width: 1024, height: 1024 }),
    },
  },
  {
    timestamps: true,
    collection: 'stories',
  },
);

const Story: Model<IStoryDocument> = mongoose.model<IStoryDocument>('Story', StorySchema);

export default Story;
