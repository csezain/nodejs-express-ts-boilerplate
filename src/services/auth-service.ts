import bcrypt from 'bcrypt';
import crypto from 'crypto';
import { prisma } from '../lib/prisma/index.js';
import { AuthRepository } from '~/repositories';
import { JwtService } from './jwt-service.js';
import type { AuthTokens, SignupResult, LoginResult } from '~/src/types/auth';
import { ApiError } from '../errors/index.js';
import {
  LoginSchema,
  SignupSchema,
  VerifyEmailSchema,
  ResendVerificationSchema,
  ForgotPasswordSchema,
  ResetPasswordSchema,
  ChangePasswordSchema,
} from '../schemas/auth-schemas.js';

export class AuthService {
  static hashPassword(password: string): Promise<string> {
    return bcrypt.hash(password, 12);
  }

  static comparePassword(
    password: string,
    hashedPassword: string,
  ): Promise<boolean> {
    return bcrypt.compare(password, hashedPassword);
  }

  static generateToken(): string {
    return crypto.randomBytes(32).toString('hex');
  }

  static isPasswordResetTokenExpired(createdAt: Date | null): boolean {
    if (!createdAt) return true;
    const now = new Date();
    const expiryTime = new Date(createdAt.getTime() + 15 * 60 * 1000); // 15 minutes
    return now > expiryTime;
  }

  static async signup(data: SignupSchema): Promise<SignupResult> {
    const existingUser = await AuthRepository.findUserByEmail(data.email);
    if (existingUser) {
      throw new ApiError(409, 'Email already exists');
    }

    const verificationToken = this.generateToken();
    const { password: _, ...user } = await AuthRepository.createUser({
      ...data,
      verificationToken,
    });
    const tokens = JwtService.generateTokens({
      userId: user.id,
      email: user.email,
      role: user.role,
    });

    const expiresAt = JwtService.calculateRefreshTokenExpiry();
    await AuthRepository.saveRefreshToken(
      user.id,
      tokens.refreshToken,
      expiresAt,
    );

    const verificationLink = `${process.env.FRONTEND_URL || 'http://localhost:3000'}/verify-email?token=${verificationToken}`;
    console.log(
      `Email verification link for ${user.email}: ${verificationLink}`,
    );

    return {
      user,
      accessToken: tokens.accessToken,
      refreshToken: tokens.refreshToken,
    };
  }

  static async login(data: LoginSchema): Promise<LoginResult> {
    const user = await AuthRepository.findUserByEmail(data.email);
    if (!user) {
      throw new ApiError(401, 'Invalid credentials');
    }

    if (!user.isActive) {
      throw new ApiError(403, 'Account is inactive');
    }

    const isPasswordValid = await this.comparePassword(
      data.password,
      user.password,
    );
    if (!isPasswordValid) {
      throw new ApiError(401, 'Invalid credentials');
    }

    const tokens = JwtService.generateTokens({
      userId: user.id,
      email: user.email,
      role: user.role,
    });

    const expiresAt = JwtService.calculateRefreshTokenExpiry();
    await AuthRepository.saveRefreshToken(
      user.id,
      tokens.refreshToken,
      expiresAt,
    );

    return {
      user,
      accessToken: tokens.accessToken,
      refreshToken: tokens.refreshToken,
    };
  }

  static async refreshToken(refreshToken: string): Promise<AuthTokens> {
    if (!refreshToken) {
      throw new ApiError(400, 'Refresh token is required');
    }

    const tokenRecord = await AuthRepository.findRefreshToken(refreshToken);
    if (!tokenRecord) {
      throw new ApiError(401, 'Invalid refresh token');
    }

    if (tokenRecord.expiresAt < new Date()) {
      await AuthRepository.deleteRefreshToken(refreshToken);
      throw new ApiError(401, 'Refresh token expired');
    }

    const payload = JwtService.verifyRefreshToken(refreshToken);
    const newTokens = JwtService.generateTokens({
      userId: payload.userId,
      email: payload.email,
      role: payload.role,
    });

    const expiresAt = JwtService.calculateRefreshTokenExpiry();
    await AuthRepository.deleteRefreshToken(refreshToken);
    await AuthRepository.saveRefreshToken(
      payload.userId,
      newTokens.refreshToken,
      expiresAt,
    );

    return newTokens;
  }

  static async logout(refreshToken?: string): Promise<void> {
    if (refreshToken) {
      await AuthRepository.deleteRefreshToken(refreshToken);
    }
  }

  static async verifyEmail(data: VerifyEmailSchema): Promise<void> {
    const user = await AuthRepository.findUserByVerificationToken(data.token);
    if (!user) {
      throw new ApiError(401, 'Invalid verification token');
    }

    if (user.isEmailVerified) {
      await AuthRepository.clearVerificationToken(user.id);
      throw new ApiError(400, 'Email already verified');
    }

    await AuthRepository.verifyUserEmailAndClearToken(user.id);
  }

  static async resendVerification(
    data: ResendVerificationSchema,
  ): Promise<void> {
    const user = await AuthRepository.findUserByEmail(data.email);
    if (!user) {
      throw new ApiError(404, 'User not found');
    }

    if (user.isEmailVerified) {
      throw new ApiError(400, 'Email already verified');
    }

    const verificationToken = this.generateToken();
    await AuthRepository.saveVerificationToken(user.id, verificationToken);

    const verificationLink = `${process.env.FRONTEND_URL || 'http://localhost:3000'}/verify-email?token=${verificationToken}`;
    console.log(
      `Email verification link for ${user.email}: ${verificationLink}`,
    );
  }

  static async forgotPassword(data: ForgotPasswordSchema): Promise<void> {
    const user = await AuthRepository.findUserByEmail(data.email);
    if (!user) {
      return;
    }

    const resetToken = this.generateToken();
    await AuthRepository.savePasswordResetToken(user.id, resetToken);

    const resetLink = `${process.env.FRONTEND_URL || 'http://localhost:3000'}/reset-password?token=${resetToken}`;
    console.log(`Password reset link for ${user.email}: ${resetLink}`);
  }

  static async resetPassword(data: ResetPasswordSchema): Promise<void> {
    const user = await AuthRepository.findUserByPasswordResetToken(data.token);
    if (!user) {
      throw new ApiError(401, 'Invalid reset token');
    }

    if (this.isPasswordResetTokenExpired(user.passwordResetTokenCreatedAt)) {
      await AuthRepository.clearPasswordResetToken(user.id);
      throw new ApiError(401, 'Reset token expired');
    }

    const hashedPassword = await this.hashPassword(data.password);
    await AuthRepository.updateUserPassword(user.id, hashedPassword);
    AuthRepository.clearPasswordResetToken(user.id);
  }

  static async changePassword(
    userId: string,
    data: ChangePasswordSchema,
  ): Promise<void> {
    const user = await prisma.user.findUnique({
      where: { id: userId },
    });
    if (!user) {
      throw new ApiError(404, 'User not found');
    }

    const isPasswordValid = await this.comparePassword(
      data.currentPassword,
      user.password,
    );
    if (!isPasswordValid) {
      throw new ApiError(401, 'Current password is incorrect');
    }

    const hashedPassword = await this.hashPassword(data.newPassword);
    await AuthRepository.updateUserPassword(userId, hashedPassword);
    AuthRepository.deleteAllRefreshTokensForUser(userId);
  }
}
