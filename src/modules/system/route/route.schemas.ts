import { z } from 'zod';
import { optionalText, tinyFlagSchema } from '../../../common/schemas/ids.js';
import type { TreeSelect } from '../../../common/tree.js';
import type { RouteTreeNode } from './route-access.js';

export const routeListQuerySchema = z.object({
  title: optionalText.meta({ description: '菜单标题', example: '用户管理' }),
  routeType: z.enum(['group', 'page', 'link']).optional().meta({
    description: '路由类型：group 目录 / page 页面 / link 外链',
    example: 'page',
  }),
  status: z
    .enum(['0', '1'])
    .optional()
    .meta({ description: '状态（0 正常 1 停用）', example: '0' }),
});

export type RouteListQuery = z.infer<typeof routeListQuerySchema>;

const routeFields = {
  parentId: z
    .number()
    .int()
    .min(0)
    .default(0)
    .meta({ description: '上级路由 ID，0 为顶级', example: 0 }),
  routeType: z.enum(['group', 'page', 'link']).meta({
    description: '路由类型：group 目录 / page 页面 / link 外链',
    example: 'page',
  }),
  name: z.string().trim().min(1).max(100).meta({
    description: '路由名称',
    example: 'User',
  }),
  path: z.string().trim().max(200).default('').meta({
    description: '路由地址',
    example: 'user',
  }),
  component: z
    .string()
    .trim()
    .max(255)
    .nullable()
    .optional()
    .meta({ description: '组件路径', example: 'system/user/index' }),
  title: z.string().trim().min(1).max(50).meta({
    description: '菜单标题',
    example: '用户管理',
  }),
  icon: z.string().trim().max(100).default('').meta({
    description: '菜单图标',
    example: 'user',
  }),
  orderNum: z.number().int().default(0).meta({
    description: '显示顺序',
    example: 1,
  }),
  hideInMenu: tinyFlagSchema.default(0).meta({
    description: '是否隐藏菜单（0 显示 1 隐藏）',
    example: 0,
  }),
  permissionId: z
    .number()
    .int()
    .positive()
    .nullable()
    .optional()
    .meta({ description: '关联权限 ID，空表示登录即可访问', example: 1 }),
  status: z.enum(['0', '1']).default('0').meta({
    description: '状态（0 正常 1 停用）',
    example: '0',
  }),
};

export const createRouteSchema = z.object(routeFields);

export type CreateRoute = z.infer<typeof createRouteSchema>;

export const updateRouteSchema = z.object({
  routeId: z
    .number()
    .int()
    .positive()
    .meta({ description: '路由 ID', example: 1 }),
  ...routeFields,
});

export type UpdateRoute = z.infer<typeof updateRouteSchema>;

export const updateRouteSortSchema = z
  .object({
    routeIds: z.string().trim().min(1).meta({
      description: '路由 ID，逗号分隔',
      example: '1,2,3',
    }),
    orderNums: z.string().trim().min(1).meta({
      description: '显示顺序，逗号分隔，与路由 ID 一一对应',
      example: '1,2,3',
    }),
  })
  .transform((value, ctx) => {
    const routeIds = value.routeIds
      .split(',')
      .map((part) => Number(part.trim()));
    const orderNums = value.orderNums
      .split(',')
      .map((part) => Number(part.trim()));
    if (
      routeIds.length !== orderNums.length ||
      routeIds.some((id) => !Number.isInteger(id) || id <= 0) ||
      orderNums.some((order) => !Number.isInteger(order))
    ) {
      ctx.addIssue({ code: 'custom', message: '路由排序参数不正确' });
      return z.NEVER;
    }
    return routeIds.map((routeId, index) => ({
      routeId,
      orderNum: orderNums[index] ?? 0,
    }));
  });

export type UpdateRouteSort = z.infer<typeof updateRouteSortSchema>;

export const routeViewSchema = z.object({
  routeId: z.number().int().meta({ description: '路由 ID', example: 1 }),
  parentId: z
    .number()
    .int()
    .meta({ description: '上级路由 ID，0 为顶级', example: 0 }),
  routeType: z.string().meta({
    description: '路由类型：group 目录 / page 页面 / link 外链',
    example: 'page',
  }),
  name: z.string().meta({ description: '路由名称', example: 'User' }),
  path: z.string().meta({ description: '路由地址', example: 'user' }),
  component: z.string().nullable().meta({
    description: '组件路径',
    example: 'system/user/index',
  }),
  title: z.string().meta({ description: '菜单标题', example: '用户管理' }),
  icon: z.string().meta({ description: '菜单图标', example: 'user' }),
  orderNum: z.number().int().meta({ description: '显示顺序', example: 1 }),
  hideInMenu: z.number().int().meta({
    description: '是否隐藏菜单（0 显示 1 隐藏）',
    example: 0,
  }),
  permissionId: z.number().int().nullable().meta({
    description: '关联权限 ID',
    example: 1,
  }),
  permissionCode: z.string().nullable().meta({
    description: '权限标识',
    example: 'system:user:list',
  }),
  status: z.string().meta({
    description: '状态（0 正常 1 停用）',
    example: '0',
  }),
});

export const routeTreeSelectSchema: z.ZodType<TreeSelect> = z.object({
  id: z.number().int().meta({ description: '节点 ID', example: 1 }),
  label: z.string().meta({ description: '节点名称', example: '系统管理' }),
  disabled: z
    .boolean()
    .meta({ description: '是否禁用（停用为 true）', example: false }),
  children: z
    .array(z.lazy(() => routeTreeSelectSchema))
    .meta({ description: '子节点' }),
});

export const routeAccessTreeSchema: z.ZodType<RouteTreeNode> = z.object({
  routeId: z.number().int().meta({ description: '路由 ID', example: 1 }),
  parentId: z
    .number()
    .int()
    .meta({ description: '上级路由 ID，0 为顶级', example: 0 }),
  routeType: z.string().meta({
    description: '路由类型：group 目录 / page 页面 / link 外链',
    example: 'page',
  }),
  name: z.string().meta({ description: '路由名称', example: 'User' }),
  path: z.string().meta({ description: '路由地址', example: 'user' }),
  component: z.string().nullable().meta({
    description: '组件路径',
    example: 'system/user/index',
  }),
  title: z.string().meta({ description: '菜单标题', example: '用户管理' }),
  icon: z.string().meta({ description: '菜单图标', example: 'user' }),
  orderNum: z.number().int().meta({ description: '显示顺序', example: 1 }),
  hideInMenu: z.number().int().meta({
    description: '是否隐藏菜单（0 显示 1 隐藏）',
    example: 0,
  }),
  permissionCode: z.string().nullable().meta({
    description: '权限标识，空表示登录即可访问',
    example: 'system:user:list',
  }),
  children: z
    .array(z.lazy(() => routeAccessTreeSchema))
    .meta({ description: '子路由' }),
});
