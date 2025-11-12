import { Response } from 'express';
import { ZodError } from 'zod';
import * as jwt from 'jsonwebtoken';
import { Prisma } from '~/generated/prisma/client';
import { ApiError } from '~/src/errors';
import { createResponse } from '~/src/helpers/createResponse';

export function handleError(error: unknown, res: Response) {
  const DEFAULT_STATUS = 500;
  const DEFAULT_MESSAGE = 'Internal server error';

  const isObject = (val: unknown): val is Record<string, unknown> =>
    typeof val === 'object' && val !== null;

  if (process.env.NODE_ENV !== 'test') {
    console.error(error);
  }

  // Handle custom AppError classes
  if (error instanceof ApiError) {
    return res
      .status(error.statusCode)
      .json(createResponse({ message: error.message, error: true }));
  }

  // Handle Zod validation errors
  if (error instanceof ZodError) {
    const details = error.issues.reduce(
      (acc: Record<string, string[]>, err) => {
        const field = (err.path || []).join('.') || 'root';
        if (!acc[field]) acc[field] = [];
        acc[field].push(err.message);
        return acc;
      },
      {} as Record<string, string[]>,
    );
    return res.status(400).json({
      ...createResponse({ message: 'Validation failed', error: true }),
      details,
    });
  }

  // Handle JWT errors
  if (error instanceof jwt.TokenExpiredError) {
    return res
      .status(401)
      .json(createResponse({ message: 'Token expired', error: true }));
  }
  if (error instanceof jwt.JsonWebTokenError) {
    return res
      .status(401)
      .json(createResponse({ message: 'Invalid token', error: true }));
  }

  // Handle Prisma errors
  if (error instanceof Prisma.PrismaClientKnownRequestError) {
    if (error.code === 'P2002') {
      return res.status(409).json(
        createResponse({
          message: 'A record with this identifier already exists.',
          error: true,
        }),
      );
    }
    if (error.code === 'P2025') {
      const entityName = error.meta?.cause || 'Record';
      return res.status(404).json(
        createResponse({
          message: `${entityName} not found.`,
          error: true,
        }),
      );
    }
  }

  // Handle errors with status property (fallback)
  if (isObject(error) && typeof error?.['status'] === 'number') {
    const status = error?.['status'] as number;
    const message = (error?.['message'] as string) || DEFAULT_MESSAGE;
    return res.status(status).json(createResponse({ message, error: true }));
  }

  return res
    .status(DEFAULT_STATUS)
    .json(createResponse({ message: DEFAULT_MESSAGE, error: true }));
}
