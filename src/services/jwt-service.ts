import jwt, { type SignOptions } from 'jsonwebtoken';
import config from '~/config';
import type { AuthTokens, JWTPayload } from '../types/auth.js';

export class JwtService {
  private static generateAccessToken(payload: JWTPayload): string {
    return jwt.sign(payload, config.env.JWT_ACCESS_SECRET, {
      expiresIn: config.env.JWT_ACCESS_EXPIRES_IN,
    } as SignOptions);
  }

  private static generateRefreshToken(payload: JWTPayload): string {
    return jwt.sign(payload, config.env.JWT_REFRESH_SECRET, {
      expiresIn: config.env.JWT_REFRESH_EXPIRES_IN,
    } as SignOptions);
  }

  static generateTokens(payload: JWTPayload): AuthTokens {
    return {
      accessToken: this.generateAccessToken(payload),
      refreshToken: this.generateRefreshToken(payload),
    };
  }

  static verifyRefreshToken(token: string): JWTPayload {
    return jwt.verify(token, config.env.JWT_REFRESH_SECRET) as JWTPayload;
  }

  static verifyAccessToken(token: string): JWTPayload {
    return jwt.verify(token, config.env.JWT_ACCESS_SECRET) as JWTPayload;
  }

  static calculateRefreshTokenExpiry(): Date {
    const expiresAt = new Date();
    expiresAt.setDate(expiresAt.getDate() + 7);
    return expiresAt;
  }
}
