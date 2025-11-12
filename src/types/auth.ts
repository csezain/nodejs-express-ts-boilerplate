import { Role, User } from '~/generated/prisma/client';

export interface JWTPayload {
  userId: string;
  email: string;
  role: Role;
}

export interface AuthTokens {
  accessToken: string;
  refreshToken: string;
}

export type AuthUser = Omit<User, 'password' | 'refreshTokens'>;

export interface AuthResponse {
  user: AuthUser;
  tokens: AuthTokens;
}

export interface LoginData {
  email: string;
  password: string;
}

export interface SignupResult {
  user: AuthUser;
  accessToken: string;
  refreshToken: string;
}

export interface LoginResult {
  user: AuthUser;
  accessToken: string;
  refreshToken: string;
}
