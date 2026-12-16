import { z } from 'zod';
import { ajaxOkSchema } from '../../common/schemas/swagger-response.js';
import { userViewSchema } from '../system/user/user.schemas.js';
import type { RouterVo } from './routers.mapper.js';

export const loginSchema = z.object({
  username: z.string().trim().min(1).max(30).meta({
    description: '用户名',
    example: 'admin',
  }),
  password: z.string().min(1).max(100).meta({
    description: '用户密码',
    example: 'admin123',
  }),
  code: z.string().trim().max(10).optional().default('').meta({
    description: '验证码',
    example: '8',
  }),
  uuid: z.string().trim().max(64).optional().default('').meta({
    description: '验证码唯一标识',
    example: 'a1b2c3d4e5f6789012345678abcdef01',
  }),
});

export type LoginBody = z.infer<typeof loginSchema>;

export const registerSchema = z.object({
  username: z.string().trim().min(2).max(30).meta({
    description: '用户名',
    example: 'ry',
  }),
  password: z.string().min(5).max(100).meta({
    description: '用户密码',
    example: 'admin123',
  }),
  confirmPassword: z.string().min(5).max(100).meta({
    description: '确认密码',
    example: 'admin123',
  }),
  code: z.string().trim().max(10).optional().default('').meta({
    description: '验证码',
    example: '8',
  }),
  uuid: z.string().trim().max(64).optional().default('').meta({
    description: '验证码唯一标识',
    example: 'a1b2c3d4e5f6789012345678abcdef01',
  }),
});

export type RegisterBody = z.infer<typeof registerSchema>;

export const unlockScreenSchema = z.object({
  password: z.string().min(1).max(100).meta({
    description: '用户密码',
    example: 'admin123',
  }),
});

export type UnlockScreenBody = z.infer<typeof unlockScreenSchema>;

/** 验证码：`{ code, msg, captchaEnabled, uuid?, img? }` */
export const captchaImageSchema = ajaxOkSchema.extend({
  captchaEnabled: z.boolean().meta({
    description: '验证码开关',
    example: true,
  }),
  uuid: z.string().optional().meta({
    description: '验证码唯一标识，关闭验证码时不返回',
    example: 'a1b2c3d4e5f6789012345678abcdef01',
  }),
  img: z.string().optional().meta({
    description: '验证码图片 Base64（无 data: 前缀），关闭验证码时不返回',
  }),
});

/** 登录：`{ code, msg, token }` */
export const loginResultSchema = ajaxOkSchema.extend({
  token: z.string().meta({
    description: '访问令牌',
    example: 'eyJhbGciOiJIUzI1NiJ9.xxx.yyy',
  }),
});

/**
 * 当前用户信息。服务直接返回平铺字段，拦截器原样放行。
 * `{ code, msg, user, roles, permissions, pwdChrtype, isDefaultModifyPwd, isPasswordExpired }`
 */
export const userInfoResultSchema = ajaxOkSchema.extend({
  user: userViewSchema.nullable().meta({ description: '当前用户' }),
  roles: z.array(z.string()).meta({
    description: '角色标识',
    example: ['admin'],
  }),
  permissions: z.array(z.string()).meta({
    description: '权限标识',
    example: ['*:*:*'],
  }),
  pwdChrtype: z.string().meta({
    description:
      '密码字符范围（0 任意 1 数字 2 英文字母 3 字母和数字 4 字母数字和特殊字符）',
    example: '0',
  }),
  isDefaultModifyPwd: z.boolean().meta({
    description: '当前密码是否为初始密码',
    example: false,
  }),
  isPasswordExpired: z.boolean().meta({
    description: '密码是否已过期',
    example: false,
  }),
});

const routerMetaSchema = z.object({
  title: z.string().meta({ description: '菜单标题', example: '用户管理' }),
  icon: z.string().meta({ description: '菜单图标', example: 'user' }),
  noCache: z.boolean().meta({ description: '是否不缓存', example: false }),
  link: z.string().nullable().meta({
    description: '外链地址，非外链为空',
    example: null,
  }),
});

/** 前端路由节点 */
export const routerVoSchema: z.ZodType<RouterVo> = z.object({
  name: z.string().meta({ description: '路由名称', example: 'User' }),
  path: z.string().meta({ description: '路由地址', example: '/system' }),
  hidden: z.boolean().meta({ description: '是否隐藏菜单', example: false }),
  redirect: z.string().optional().meta({
    description: '重定向地址',
    example: 'noRedirect',
  }),
  component: z.string().optional().meta({
    description: '组件路径（Layout / ParentView / InnerLink / 页面组件）',
    example: 'Layout',
  }),
  query: z.string().optional().meta({ description: '路由参数' }),
  alwaysShow: z.boolean().optional().meta({
    description: '是否始终显示根目录',
    example: true,
  }),
  meta: routerMetaSchema.meta({ description: '路由元信息' }),
  children: z
    .array(z.lazy(() => routerVoSchema))
    .optional()
    .meta({ description: '子路由' }),
});
