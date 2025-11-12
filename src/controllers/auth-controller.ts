import { Request, Response } from 'express';
import { AuthService } from '~/services';
import {
  signupSchema,
  loginSchema,
  verifyEmailSchema,
  resendVerificationSchema,
  forgotPasswordSchema,
  resetPasswordSchema,
  changePasswordSchema,
} from '../schemas/auth-schemas.js';
import { handleError } from '../utils/index.js';
import { createResponse } from '../helpers/createResponse.js';
import type { AuthRequest } from '../middleware/auth.js';

export class AuthController {
  static async signup(req: Request, res: Response) {
    try {
      const validatedData = signupSchema.parse(req.body);
      const result = await AuthService.signup(validatedData);
      return res.status(201).json(
        createResponse({
          data: result,
          message: 'User created successfully',
        }),
      );
    } catch (error) {
      return handleError(error, res);
    }
  }

  static async login(req: Request, res: Response) {
    try {
      const validatedData = loginSchema.parse(req.body);
      const result = await AuthService.login(validatedData);
      return res.json(
        createResponse({ data: result, message: 'Login successful' }),
      );
    } catch (error) {
      return handleError(error, res);
    }
  }

  static async refresh(req: Request, res: Response) {
    try {
      const { refreshToken } = req.body;
      const tokens = await AuthService.refreshToken(refreshToken);
      return res.json(
        createResponse({
          data: tokens,
          message: 'Token refreshed successfully',
        }),
      );
    } catch (error) {
      return handleError(error, res);
    }
  }

  static async logout(req: Request, res: Response) {
    try {
      const { refreshToken } = req.body;
      await AuthService.logout(refreshToken);
      return res.json(createResponse({ message: 'Logged out successfully' }));
    } catch (error) {
      return handleError(error, res);
    }
  }

  static async verifyEmail(req: Request, res: Response) {
    try {
      const validatedData = verifyEmailSchema.parse(req.body);
      await AuthService.verifyEmail(validatedData);
      return res.json(
        createResponse({ message: 'Email verified successfully' }),
      );
    } catch (error) {
      return handleError(error, res);
    }
  }

  static async resendVerification(req: Request, res: Response) {
    try {
      const validatedData = resendVerificationSchema.parse(req.body);
      await AuthService.resendVerification(validatedData);
      return res.json(
        createResponse({ message: 'Verification email sent successfully' }),
      );
    } catch (error) {
      return handleError(error, res);
    }
  }

  static async forgotPassword(req: Request, res: Response) {
    try {
      const validatedData = forgotPasswordSchema.parse(req.body);
      await AuthService.forgotPassword(validatedData);
      return res.json(
        createResponse({
          message: 'If the email exists, a password reset link has been sent',
        }),
      );
    } catch (error) {
      return handleError(error, res);
    }
  }

  static async resetPassword(req: Request, res: Response) {
    try {
      const validatedData = resetPasswordSchema.parse(req.body);
      await AuthService.resetPassword(validatedData);
      return res.json(
        createResponse({ message: 'Password reset successfully' }),
      );
    } catch (error) {
      return handleError(error, res);
    }
  }

  static async changePassword(req: AuthRequest, res: Response) {
    try {
      if (!req.user) {
        return res
          .status(401)
          .json(createResponse({ message: 'Not authenticated', error: true }));
      }
      const validatedData = changePasswordSchema.parse(req.body);
      await AuthService.changePassword(req.user.userId, validatedData);
      return res.json(
        createResponse({ message: 'Password changed successfully' }),
      );
    } catch (error) {
      return handleError(error, res);
    }
  }
}
