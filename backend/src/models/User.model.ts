import mongoose, { Schema, Document, Model } from 'mongoose';
import { randomUUID } from 'crypto';

export interface IOAuthProvider {
  provider: string;
  providerId: string;
}

export interface IUser {
  email: string;
  passwordHash: string;
  name: string;
  role: 'user' | 'admin';
  tokenBalance: number;
  oauthProviders: IOAuthProvider[];
  refreshToken: string | null;
  resetPasswordOtp: string | null;
  resetPasswordOtpExpires: Date | null;
  isEmailVerified: boolean;
  emailVerificationOtp: string | null;
  emailVerificationOtpExpires: Date | null;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

export interface IUserDocument extends IUser, Document<string> {}

const OAuthProviderSchema = new Schema<IOAuthProvider>(
  {
    provider: { type: String, required: true },
    providerId: { type: String, required: true },
  },
  { _id: false },
);

const UserSchema = new Schema<IUserDocument>(
  {
    _id: {
      type: String,
      default: () => randomUUID(),
      index: true,
      unique:true,
    },
    email: {
      type: String,
      required: true,
      unique: true,
      index: true,
    },
    passwordHash: { type: String, required: true },
    name: { type: String, required: true },
    role: {
      type: String,
      enum: ['user', 'admin'],
      default: 'user',
    },
    tokenBalance: { type: Number, default: 0 },
    oauthProviders: { type: [OAuthProviderSchema], default: [] },
    refreshToken: { type: String, default: null },
    resetPasswordOtp: { type: String, default: null },
    resetPasswordOtpExpires: { type: Date, default: null },
    isEmailVerified: { type: Boolean, default: false },
    emailVerificationOtp: { type: String, default: null },
    emailVerificationOtpExpires: { type: Date, default: null },
    isActive: { type: Boolean, default: true },
  },
  {
    timestamps: true,
    collection: 'users',
  },
);

const User: Model<IUserDocument> = mongoose.model<IUserDocument>('User', UserSchema);

export default User;
