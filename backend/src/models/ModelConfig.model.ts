import mongoose, { Schema, Document, Model } from 'mongoose';

export interface ITokenCostEntry {
  width: number;
  height: number;
  tokensPerImage: number;
}

export interface IModelConfig {
  name: string;
  displayName: string;
  provider: 'openai' | 'stability' | 'replicate';
  isActive: boolean;
  supportedSizes: string[];
  supportedStyles: string[];
  supportedFormats: string[];
  tokenCostTable: ITokenCostEntry[];
  defaultParams: Record<string, unknown>;
  createdAt: Date;
  updatedAt: Date;
}

export interface IModelConfigDocument extends IModelConfig, Document {}

const TokenCostEntrySchema = new Schema<ITokenCostEntry>(
  {
    width: { type: Number, required: true },
    height: { type: Number, required: true },
    tokensPerImage: { type: Number, required: true },
  },
  { _id: false },
);

const ModelConfigSchema = new Schema<IModelConfigDocument>(
  {
    name: {
      type: String,
      required: true,
      unique: true,
    },
    displayName: { type: String, required: true },
    provider: {
      type: String,
      enum: ['openai', 'stability', 'replicate'],
      required: true,
    },
    isActive: { type: Boolean, default: true },
    supportedSizes: { type: [String], default: [] },
    supportedStyles: { type: [String], default: [] },
    supportedFormats: { type: [String], default: [] },
    tokenCostTable: { type: [TokenCostEntrySchema], default: [] },
    defaultParams: { type: Schema.Types.Mixed, default: {} },
  },
  {
    timestamps: true,
    collection: 'model_configs',
  },
);

const ModelConfig: Model<IModelConfigDocument> = mongoose.model<IModelConfigDocument>(
  'ModelConfig',
  ModelConfigSchema,
);

export default ModelConfig;
