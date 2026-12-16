import { z } from 'zod';
import { optionalText } from '../../../common/schemas/ids.js';
import { pageQuerySchema } from '../../../common/schemas/page.query.js';

export const postListQuerySchema = pageQuerySchema.extend({
  postCode: optionalText,
  postName: optionalText,
  status: z.enum(['0', '1']).optional(),
});

export type PostListQuery = z.infer<typeof postListQuerySchema>;

const postFields = {
  postCode: z.string().trim().min(1).max(64),
  postName: z.string().trim().min(1).max(50),
  postSort: z.number().int(),
  status: z.enum(['0', '1']).default('0'),
  remark: z.string().trim().max(500).nullable().optional(),
};

export const createPostSchema = z.object(postFields);
export type CreatePost = z.infer<typeof createPostSchema>;

export const updatePostSchema = z.object({
  postId: z.number().int().positive(),
  ...postFields,
});
export type UpdatePost = z.infer<typeof updatePostSchema>;
