import { z } from 'zod';
import { optionalText } from '../../../common/schemas/ids.js';
import { pageQuerySchema } from '../../../common/schemas/page.query.js';

export const logininforListQuerySchema = pageQuerySchema.extend({
  ipaddr: optionalText.meta({
    description: '登录地址',
    example: '127.0.0.1',
  }),
  userName: optionalText.meta({ description: '用户账号', example: 'admin' }),
  status: z
    .enum(['0', '1'])
    .optional()
    .meta({ description: '登录状态（0 成功 1 失败）', example: '0' }),
  beginTime: optionalText.meta({
    description: '开始时间',
    example: '2024-01-01',
  }),
  endTime: optionalText.meta({
    description: '结束时间',
    example: '2024-12-31',
  }),
});

export type LogininforListQuery = z.infer<typeof logininforListQuerySchema>;

/** 登录日志响应 */
export const logininforViewSchema = z.object({
  infoId: z.number().int().meta({ description: '访问编号', example: 1 }),
  userName: z.string().meta({ description: '用户账号', example: 'admin' }),
  ipaddr: z.string().meta({ description: '登录地址', example: '127.0.0.1' }),
  loginLocation: z
    .string()
    .meta({ description: '登录地点', example: '内网IP' }),
  browser: z.string().meta({ description: '浏览器', example: 'Chrome' }),
  os: z.string().meta({ description: '操作系统', example: 'Mac OS' }),
  status: z.string().meta({
    description: '登录状态（0 成功 1 失败）',
    example: '0',
  }),
  msg: z.string().meta({ description: '提示消息', example: '登录成功' }),
  loginTime: z.string().nullable().meta({
    description: '访问时间',
    example: '2024-01-01 12:00:00',
  }),
});
