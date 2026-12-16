import { z } from 'zod';

export const onlineListQuerySchema = z.object({
  ipaddr: z.string().trim().optional().meta({
    description: '登录 IP',
    example: '127.0.0.1',
  }),
  userName: z.string().trim().optional().meta({
    description: '用户名称',
    example: 'admin',
  }),
});

export type OnlineListQuery = z.infer<typeof onlineListQuerySchema>;

export const tokenIdSchema = z.string().trim().min(1).max(64).meta({
  description: '会话编号',
  example: 'a1b2c3d4e5f64789',
});

export const onlineViewSchema = z.object({
  tokenId: z.string().meta({
    description: '会话编号',
    example: 'a1b2c3d4e5f64789',
  }),
  deptName: z.string().meta({ description: '部门名称', example: '研发部门' }),
  userName: z.string().meta({ description: '用户名称', example: 'admin' }),
  ipaddr: z.string().meta({ description: '登录 IP', example: '127.0.0.1' }),
  loginLocation: z
    .string()
    .meta({ description: '登录地点', example: '内网IP' }),
  browser: z.string().meta({ description: '浏览器', example: 'Chrome' }),
  os: z.string().meta({ description: '操作系统', example: 'Mac OS' }),
  loginTime: z.number().int().meta({
    description: '登录时间（毫秒时间戳）',
    example: 1735689600000,
  }),
});
