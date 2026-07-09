import { z } from 'zod';

export const loginRequestSchema = z.object({
  username: z.string().min(3).max(64),
  password: z.string().min(6).max(128),
});

export const tokenPairSchema = z.object({
  accessToken: z.string().min(10),
  refreshToken: z.string().min(10),
  /** Access-token lifetime in seconds. */
  expiresInSec: z.number().int().positive(),
});

export const loginResponseSchema = z.object({
  user: z.object({
    id: z.string().min(1),
    name: z.string().min(1),
  }),
  tokens: tokenPairSchema,
});

export const refreshRequestSchema = z.object({
  refreshToken: z.string().min(10),
});

export const refreshResponseSchema = tokenPairSchema;

export type LoginRequest = z.infer<typeof loginRequestSchema>;
export type TokenPair = z.infer<typeof tokenPairSchema>;
export type LoginResponse = z.infer<typeof loginResponseSchema>;
