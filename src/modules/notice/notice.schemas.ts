import { z } from 'zod';
import { idListSchema, optionalText } from '../../common/schemas/ids.js';
import { pageQuerySchema } from '../../common/schemas/page.query.js';

export const noticeListQuerySchema = pageQuerySchema.extend({
  noticeTitle: optionalText,
  noticeType: z.enum(['1', '2']).optional(),
  createBy: optionalText,
});

export type NoticeListQuery = z.infer<typeof noticeListQuerySchema>;

const noticeFields = {
  noticeTitle: z.string().trim().min(1).max(50),
  noticeType: z.enum(['1', '2']),
  noticeContent: z.string().nullable().optional(),
  status: z.enum(['0', '1']).default('0'),
  remark: z.string().trim().max(255).nullable().optional(),
};

export const createNoticeSchema = z.object(noticeFields);
export type CreateNotice = z.infer<typeof createNoticeSchema>;

export const updateNoticeSchema = z.object({
  noticeId: z.number().int().positive(),
  ...noticeFields,
});
export type UpdateNotice = z.infer<typeof updateNoticeSchema>;

export const markReadSchema = z.object({
  noticeId: z.coerce.number().int().positive(),
});
export type MarkRead = z.infer<typeof markReadSchema>;

export const markReadAllSchema = z.object({
  ids: idListSchema,
});
export type MarkReadAll = z.infer<typeof markReadAllSchema>;

export const noticeReadUsersQuerySchema = pageQuerySchema.extend({
  noticeId: z.coerce.number().int().positive(),
  searchValue: optionalText,
});
export type NoticeReadUsersQuery = z.infer<typeof noticeReadUsersQuerySchema>;
