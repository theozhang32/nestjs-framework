import { z } from 'zod';
import { idListSchema, optionalText } from '../../common/schemas/ids.js';
import { pageQuerySchema } from '../../common/schemas/page.query.js';
import { ajaxResultSchema } from '../../common/schemas/swagger-response.js';

export const noticeListQuerySchema = pageQuerySchema.extend({
  noticeTitle: optionalText.meta({
    description: '公告标题',
    example: '系统维护通知',
  }),
  noticeType: z
    .enum(['1', '2'])
    .optional()
    .meta({ description: '公告类型（1 通知 2 公告）', example: '1' }),
  createBy: optionalText.meta({ description: '创建者', example: 'admin' }),
});

export type NoticeListQuery = z.infer<typeof noticeListQuerySchema>;

const noticeFields = {
  noticeTitle: z.string().trim().min(1).max(50).meta({
    description: '公告标题',
    example: '系统维护通知',
  }),
  noticeType: z.enum(['1', '2']).meta({
    description: '公告类型（1 通知 2 公告）',
    example: '1',
  }),
  noticeContent: z.string().nullable().optional().meta({
    description: '公告内容',
    example: '系统将于今晚维护',
  }),
  status: z.enum(['0', '1']).default('0').meta({
    description: '状态（0 正常 1 关闭）',
    example: '0',
  }),
  remark: z.string().trim().max(255).nullable().optional().meta({
    description: '备注',
    example: '',
  }),
};

export const createNoticeSchema = z.object(noticeFields);
export type CreateNotice = z.infer<typeof createNoticeSchema>;

export const updateNoticeSchema = z.object({
  noticeId: z
    .number()
    .int()
    .positive()
    .meta({ description: '公告 ID', example: 1 }),
  ...noticeFields,
});
export type UpdateNotice = z.infer<typeof updateNoticeSchema>;

export const markReadSchema = z.object({
  noticeId: z.coerce.number().int().positive().meta({
    description: '公告 ID',
    example: 1,
  }),
});
export type MarkRead = z.infer<typeof markReadSchema>;

export const markReadAllSchema = z.object({
  ids: idListSchema.meta({
    description: '公告 ID，逗号分隔',
    example: '1,2,3',
  }),
});
export type MarkReadAll = z.infer<typeof markReadAllSchema>;

export const noticeReadUsersQuerySchema = pageQuerySchema.extend({
  noticeId: z.coerce.number().int().positive().meta({
    description: '公告 ID',
    example: 1,
  }),
  searchValue: optionalText.meta({
    description: '用户名称或昵称',
    example: 'admin',
  }),
});
export type NoticeReadUsersQuery = z.infer<typeof noticeReadUsersQuerySchema>;

const dateTimeExample = '2026-01-01 12:00:00';

export const noticeViewSchema = z.object({
  noticeId: z.number().int().meta({ description: '公告 ID', example: 1 }),
  noticeTitle: z
    .string()
    .meta({ description: '公告标题', example: '系统维护通知' }),
  noticeType: z.string().meta({
    description: '公告类型（1 通知 2 公告）',
    example: '1',
  }),
  noticeContent: z.string().nullable().meta({
    description: '公告内容',
    example: '系统将于今晚维护',
  }),
  status: z.string().meta({
    description: '状态（0 正常 1 关闭）',
    example: '0',
  }),
  createBy: z.string().meta({ description: '创建者', example: 'admin' }),
  createTime: z.string().nullable().meta({
    description: '创建时间',
    example: dateTimeExample,
  }),
  updateBy: z.string().meta({ description: '更新者', example: 'admin' }),
  updateTime: z.string().nullable().meta({
    description: '更新时间',
    example: dateTimeExample,
  }),
  remark: z.string().nullable().meta({ description: '备注', example: '' }),
});

export const noticeTopViewSchema = z.object({
  noticeId: z.number().int().meta({ description: '公告 ID', example: 1 }),
  noticeTitle: z
    .string()
    .meta({ description: '公告标题', example: '系统维护通知' }),
  noticeType: z.string().meta({
    description: '公告类型（1 通知 2 公告）',
    example: '1',
  }),
  status: z.string().meta({
    description: '状态（0 正常 1 关闭）',
    example: '0',
  }),
  createBy: z.string().meta({ description: '创建者', example: 'admin' }),
  createTime: z.string().nullable().meta({
    description: '创建时间',
    example: dateTimeExample,
  }),
  isRead: z.boolean().meta({ description: '当前用户是否已读', example: false }),
});

/** 顶部通知：`{ code, msg, data, unreadCount }`，data 为通知数组 */
export const noticeTopResultSchema = ajaxResultSchema(
  noticeTopViewSchema.array(),
).extend({
  unreadCount: z.number().int().meta({ description: '未读数量', example: 1 }),
});

export const noticeReadUserViewSchema = z.object({
  userId: z.number().int().meta({ description: '用户 ID', example: 1 }),
  userName: z.string().meta({ description: '用户名称', example: 'admin' }),
  nickName: z.string().meta({ description: '用户昵称', example: '管理员' }),
  deptName: z
    .string()
    .nullable()
    .meta({ description: '部门名称', example: '研发部门' }),
  phonenumber: z
    .string()
    .meta({ description: '手机号码', example: '15888888888' }),
  readTime: z.string().nullable().meta({
    description: '阅读时间',
    example: dateTimeExample,
  }),
});
