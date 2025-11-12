import { prisma } from '../lib/prisma/index.js';
import { AuthService } from '~/services';

export class AuthRepository {
  static async createUser(data: {
    email: string;
    password: string;
    firstName: string;
    lastName: string;
    role?: string;
    phone?: string;
    verificationToken?: string;
  }) {
    const hashedPassword = await AuthService.hashPassword(data.password);

    return prisma.user.create({
      data: {
        email: data.email,
        password: hashedPassword,
        firstName: data.firstName,
        lastName: data.lastName,
        phone: data.phone,
        verificationToken: data.verificationToken,
      },
    });
  }

  static async findUserByEmail(email: string) {
    return prisma.user.findUnique({
      where: { email },
    });
  }

  static async findUserById(id: string) {
    return prisma.user.findUnique({
      where: { id },
      select: {
        id: true,
        email: true,
        firstName: true,
        lastName: true,
        role: true,
      },
    });
  }

  static async saveRefreshToken(
    userId: string,
    token: string,
    expiresAt: Date,
  ) {
    return prisma.refreshToken.create({
      data: {
        userId,
        token,
        expiresAt,
      },
    });
  }

  static async findRefreshToken(token: string) {
    return prisma.refreshToken.findUnique({
      where: { token },
      include: { user: true },
    });
  }

  static async deleteRefreshToken(token: string) {
    return prisma.refreshToken.delete({
      where: { token },
    });
  }

  static async deleteAllRefreshTokensForUser(userId: string) {
    return prisma.refreshToken.deleteMany({
      where: { userId },
    });
  }

  static async deleteExpiredTokens() {
    return prisma.refreshToken.deleteMany({
      where: {
        expiresAt: {
          lt: new Date(),
        },
      },
    });
  }

  static async saveVerificationToken(userId: string, token: string) {
    return prisma.user.update({
      where: { id: userId },
      data: { verificationToken: token },
    });
  }

  static async findUserByVerificationToken(token: string) {
    return prisma.user.findFirst({
      where: { verificationToken: token },
    });
  }

  static async clearVerificationToken(userId: string) {
    return prisma.user.update({
      where: { id: userId },
      data: { verificationToken: null },
    });
  }

  static async savePasswordResetToken(userId: string, token: string) {
    return prisma.user.update({
      where: { id: userId },
      data: {
        passwordResetToken: token,
        passwordResetTokenCreatedAt: new Date(),
      },
    });
  }

  static async findUserByPasswordResetToken(token: string) {
    return prisma.user.findFirst({
      where: { passwordResetToken: token },
      select: {
        id: true,
        email: true,
        password: true,
        firstName: true,
        lastName: true,
        phone: true,
        role: true,
        isActive: true,
        isEmailVerified: true,
        verificationToken: true,
        passwordResetToken: true,
        passwordResetTokenCreatedAt: true,
        createdAt: true,
        updatedAt: true,
      },
    });
  }

  static async clearPasswordResetToken(userId: string) {
    return prisma.user.update({
      where: { id: userId },
      data: {
        passwordResetToken: null,
        passwordResetTokenCreatedAt: null,
      },
    });
  }

  static async updateUserPassword(userId: string, hashedPassword: string) {
    return prisma.user.update({
      where: { id: userId },
      data: { password: hashedPassword },
    });
  }

  static async verifyUserEmailAndClearToken(userId: string) {
    return prisma.user.update({
      where: { id: userId },
      data: {
        isEmailVerified: true,
        verificationToken: null,
      },
    });
  }
}
