import 'dotenv/config';
import z from 'zod';

// Load environment variables from .env file
const envs = process.env;

// Define environment variable schema
const envSchema = z.object({
  NODE_ENV: z
    .enum(['development', 'production', 'test'])
    .default('development'),
  PORT: z.string().transform(Number).default(3000),
  ORIGINS: z.string(),
  DATABASE_URL: z.string(),
  JWT_ACCESS_SECRET: z.string(),
  JWT_REFRESH_SECRET: z.string(),
  JWT_ACCESS_EXPIRES_IN: z.string().default('15m'),
  JWT_REFRESH_EXPIRES_IN: z.string().default('7d'),
});

// Parse and validate environment variables
export const env = envSchema.parse(envs);
// Export type
export type EnvironmentVariablesType = z.infer<typeof envSchema>;
