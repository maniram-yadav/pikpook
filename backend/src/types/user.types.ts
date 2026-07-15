export interface IOAuthProvider {
  provider: string;
  providerId: string;
}

// Plain, storage-agnostic user shape shared by both the MongoDB and
// PostgreSQL repository implementations (see DB_PROVIDER in config).
export interface IUserRecord {
  id: string;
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

export interface AuthPayload {
  sub: string;
  email: string;
  role: 'user' | 'admin';
  iat?: number;
  exp?: number;
}

export interface RegisterInput {
  email: string;
  password: string;
  name: string;
}

export interface LoginInput {
  email: string;
  password: string;
}

export interface TokenPair {
  accessToken: string;
  refreshToken: string;
}

export interface UserProfile {
  id: string;
  email: string;
  name: string;
  role: 'user' | 'admin';
  tokenBalance: number;
  createdAt: Date;
}
