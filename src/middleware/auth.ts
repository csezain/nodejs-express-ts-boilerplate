import { Request, Response, NextFunction } from 'express';
import { prisma } from '~/src/lib/prisma';
import { JwtService } from '~/services';
import { handleError } from '../utils/index.js';
import { createResponse } from '../helpers/createResponse.js';

export interface AuthRequest extends Request {
  user?: {
    userId: string;
    email: string;
    role: string;
  };
}

export const authenticate = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction,
) => {
  try {
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return res
        .status(401)
        .json(createResponse({ message: 'No token provided', error: true }));
    }

    const token = authHeader.substring(7);

    const decoded = JwtService.verifyAccessToken(token);

    const user = await prisma.user.findUnique({
      where: { id: decoded.userId },
      select: {
        id: true,
        email: true,
        role: true,
        isActive: true,
      },
    });

    if (!user || !user.isActive) {
      return res.status(401).json(
        createResponse({
          message: 'User not found or inactive',
          error: true,
        }),
      );
    }

    req.user = {
      userId: user.id,
      email: user.email,
      role: user.role,
    };

    next();
  } catch (error) {
    return handleError(error, res);
  }
};

export const authorize = (...roles: string[]) => {
  return (req: AuthRequest, res: Response, next: NextFunction) => {
    if (!req.user) {
      return res
        .status(401)
        .json(createResponse({ message: 'Not authenticated', error: true }));
    }

    if (!roles.includes(req.user.role)) {
      return res
        .status(403)
        .json(
          createResponse({ message: 'Insufficient permissions', error: true }),
        );
    }

    next();
  };
};
