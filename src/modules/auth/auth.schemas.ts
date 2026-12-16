import { z } from 'zod';

export const loginSchema = z.object({
  username: z.string().trim().min(1).max(30),
  password: z.string().min(1).max(100),
  code: z.string().trim().max(10).optional().default(''),
  uuid: z.string().trim().max(64).optional().default(''),
});

export type LoginBody = z.infer<typeof loginSchema>;

export const registerSchema = z.object({
  username: z.string().trim().min(2).max(30),
  password: z.string().min(5).max(100),
  confirmPassword: z.string().min(5).max(100),
  code: z.string().trim().max(10).optional().default(''),
  uuid: z.string().trim().max(64).optional().default(''),
});

export type RegisterBody = z.infer<typeof registerSchema>;

export const unlockScreenSchema = z.object({
  password: z.string().min(1).max(100),
});

export type UnlockScreenBody = z.infer<typeof unlockScreenSchema>;
