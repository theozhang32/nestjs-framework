import { z } from 'zod';

export const onlineListQuerySchema = z.object({
  ipaddr: z.string().trim().optional(),
  userName: z.string().trim().optional(),
});

export type OnlineListQuery = z.infer<typeof onlineListQuerySchema>;

export const tokenIdSchema = z.string().trim().min(1).max(64);
