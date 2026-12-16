import { z } from 'zod';

export const downloadQuerySchema = z.object({
  fileName: z.string().trim().min(1),
  delete: z.stringbool().optional().default(false),
});
export type DownloadQuery = z.infer<typeof downloadQuerySchema>;

export const downloadResourceQuerySchema = z.object({
  resource: z.string().trim().min(1),
});
export type DownloadResourceQuery = z.infer<typeof downloadResourceQuerySchema>;
