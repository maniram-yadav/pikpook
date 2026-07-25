import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import crypto from 'crypto';
import { config } from '../config';
import { userRepository } from '../repositories/user.repository.factory';
import { createLogger } from '../config/logger';
import { AppError } from '../middleware/errorHandler';
import { emailService } from './email.service';
import {
  RegisterInput,
  LoginInput,
  TokenPair,
  UserProfile,
  AuthPayload,
  IUserRecord,
} from '../types/user.types';

const logger = createLogger('auth-service');

const BCRYPT_ROUNDS = 12;
const OTP_EXPIRY_MS = 10 * 60 * 1000; // 10 minutes

class AuthService {
  async register(input: RegisterInput): Promise<{ user: UserProfile }> {
    const existing = await userRepository.findByEmail(input.email);
    if (existing) {
      throw new AppError('Email already registered', 409, 'EMAIL_EXISTS');
    }

    const passwordHash = await bcrypt.hash(input.password, BCRYPT_ROUNDS);
    const otp = crypto.randomInt(100000, 1000000).toString();
    const otpExpires = new Date(Date.now() + OTP_EXPIRY_MS);

    const user = await userRepository.create({
      email: input.email,
      name: input.name,
      passwordHash,
      role: 'user',
      tokenBalance: 0,
      oauthProviders: [],
      refreshToken: null,
      resetPasswordOtp: null,
      resetPasswordOtpExpires: null,
      isEmailVerified: false,
      emailVerificationOtp: otp,
      emailVerificationOtpExpires: otpExpires,
      isActive: true,
    } as Partial<IUserRecord>);

    logger.info('User registered, awaiting email verification', { userId: user.id, email: user.email });

    try {
      await emailService.sendVerificationOtpEmail(user.name, user.email, otp);
    } catch (error) {
      logger.error('Failed to email verification OTP', { userId: user.id, error });
    }

    return { user: this.toProfile(user) };
  }

  async login(
    input: LoginInput,
  ): Promise<{ user: UserProfile; tokens: TokenPair }> {
    const user = await userRepository.findByEmail(input.email);
    if (!user) {
      throw new AppError('Invalid email or password', 401, 'INVALID_CREDENTIALS');
    }

    const isMatch = await bcrypt.compare(input.password, user.passwordHash);
    if (!isMatch) {
      throw new AppError('Invalid email or password', 401, 'INVALID_CREDENTIALS');
    }

    if (!user.isActive) {
      throw new AppError('Account is deactivated', 403, 'ACCOUNT_DEACTIVATED');
    }

    if (!user.isEmailVerified) {
      throw new AppError('Email not verified', 403, 'EMAIL_NOT_VERIFIED');
    }

    const tokens = await this.generateTokens(user);

    logger.debug('User logged in', { userId: user.id, email: user.email });

    return { user: this.toProfile(user), tokens };
  }

  async verifyEmail(email: string, otp: string): Promise<void> {
    const user = await userRepository.findByEmail(email);
    if (!user) {
      throw new AppError('Invalid or expired OTP', 400, 'INVALID_VERIFICATION_OTP');
    }

    if (user.isEmailVerified) {
      return;
    }

    const isValidOtp =
      user.emailVerificationOtp === otp &&
      user.emailVerificationOtpExpires !== null &&
      user.emailVerificationOtpExpires.getTime() > Date.now();

    if (!isValidOtp) {
      throw new AppError('Invalid or expired OTP', 400, 'INVALID_VERIFICATION_OTP');
    }

    await userRepository.updateById(user.id, {
      isEmailVerified: true,
      emailVerificationOtp: null,
      emailVerificationOtpExpires: null,
    });

    logger.info('Email verified', { userId: user.id });

    void emailService.sendWelcomeEmail(user.name, user.email, user.tokenBalance);
  }

  async resendVerificationOtp(email: string): Promise<void> {
    const user = await userRepository.findByEmail(email);
    if (!user || user.isEmailVerified) {
      // Don't reveal whether the email exists or is already verified
      logger.debug('Verification OTP resend requested for unknown/verified email', { email });
      return;
    }

    const otp = crypto.randomInt(100000, 1000000).toString();
    const otpExpires = new Date(Date.now() + OTP_EXPIRY_MS);

    await userRepository.updateById(user.id, {
      emailVerificationOtp: otp,
      emailVerificationOtpExpires: otpExpires,
    });

    logger.info('Verification OTP resent', { userId: user.id });

    try {
      await emailService.sendVerificationOtpEmail(user.name, user.email, otp);
    } catch (error) {
      logger.error('Failed to email verification OTP', { userId: user.id, error });
    }
  }

  async refreshTokens(refreshToken: string): Promise<TokenPair> {
    let payload: AuthPayload;
    try {
      payload = jwt.verify(refreshToken, config.jwtSecret) as AuthPayload;
    } catch {
      throw new AppError('Invalid refresh token', 401, 'INVALID_REFRESH_TOKEN');
    }

    const user = await userRepository.findById(payload.sub);
    if (!user || user.refreshToken !== refreshToken) {
      throw new AppError('Invalid refresh token', 401, 'INVALID_REFRESH_TOKEN');
    }

    const tokens = await this.generateTokens(user);

    logger.debug('Tokens refreshed', { userId: user.id });

    return tokens;
  }

  async logout(userId: string): Promise<void> {
    await userRepository.setRefreshToken(userId, null);
    logger.info('User logged out', { userId });
  }

  async forgotPassword(email: string): Promise<void> {
    const user = await userRepository.findByEmail(email);
    if (!user) {
      // Don't reveal whether email exists
      logger.debug('Forgot password requested for non-existent email', { email });
      return;
    }

    const otp = crypto.randomInt(100000, 1000000).toString();
    const otpExpires = new Date(Date.now() + OTP_EXPIRY_MS);

    await userRepository.updateById(user.id, {
      resetPasswordOtp: otp,
      resetPasswordOtpExpires: otpExpires,
    });

    logger.info('Password reset OTP generated', { userId: user.id });

    try {
      await emailService.sendPasswordResetOtpEmail(user.email, otp);
    } catch (error) {
      // Don't leak whether the send failed to the caller — avoids user enumeration.
      logger.error('Failed to email password reset OTP', { userId: user.id, error });
    }
  }

  async resetPassword(email: string, otp: string, newPassword: string): Promise<void> {
    const user = await userRepository.findByEmail(email);
    const isValidOtp =
      user &&
      user.resetPasswordOtp === otp &&
      user.resetPasswordOtpExpires !== null &&
      user.resetPasswordOtpExpires.getTime() > Date.now();

    if (!user || !isValidOtp) {
      throw new AppError('Invalid or expired OTP', 400, 'INVALID_RESET_OTP');
    }

    const passwordHash = await bcrypt.hash(newPassword, BCRYPT_ROUNDS);

    await userRepository.updateById(user.id, {
      passwordHash,
      resetPasswordOtp: null,
      resetPasswordOtpExpires: null,
      refreshToken: null,
    });

    logger.info('Password reset successfully', { userId: user.id });

    void emailService.sendPasswordChangedEmail(user.name, user.email);
  }

  async getProfile(userId: string): Promise<UserProfile> {
    const user = await userRepository.findById(userId);
    if (!user) {
      throw new AppError('User not found', 404, 'USER_NOT_FOUND');
    }
    return this.toProfile(user);
  }

  private async generateTokens(user: IUserRecord): Promise<TokenPair> {
    const payload: Omit<AuthPayload, 'iat' | 'exp'> = {
      sub: user.id,
      email: user.email,
      role: user.role,
    };

    const accessToken = jwt.sign(payload, config.jwtSecret, {
      expiresIn: config.accessTokenExpiresIn as jwt.SignOptions['expiresIn'],
    });

    const refreshToken = jwt.sign(payload, config.jwtSecret, {
      expiresIn: config.refreshTokenExpiresIn as jwt.SignOptions['expiresIn'],
    });

    await userRepository.setRefreshToken(user.id, refreshToken);

    return { accessToken, refreshToken };
  }

  private toProfile(user: IUserRecord): UserProfile {
    return {
      id: user.id,
      email: user.email,
      name: user.name,
      role: user.role,
      tokenBalance: user.tokenBalance,
      createdAt: user.createdAt,
    };
  }
}

export const authService = new AuthService();
