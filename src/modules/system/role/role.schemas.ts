import { z } from 'zod';
import { optionalText, tinyFlagSchema } from '../../../common/schemas/ids.js';
import { pageQuerySchema } from '../../../common/schemas/page.query.js';
import { ajaxOkSchema } from '../../../common/schemas/swagger-response.js';
import type { TreeSelect } from '../../../common/tree.js';

const dateTimeExample = '2024-01-01 12:00:00';

const dataScopeMeta = {
  description:
    '数据范围（1 所有数据权限 2 自定义数据权限 3 本部门数据权限 4 本部门及以下数据权限 5 仅本人数据权限）',
  example: '1' as const,
};

const dataScopeSchema = z.enum(['1', '2', '3', '4', '5']).meta(dataScopeMeta);

export const roleListQuerySchema = pageQuerySchema.extend({
  roleName: optionalText.meta({
    description: '角色名称',
    example: '普通角色',
  }),
  roleKey: optionalText.meta({
    description: '角色权限字符',
    example: 'common',
  }),
  status: z
    .enum(['0', '1'])
    .optional()
    .meta({ description: '角色状态（0 正常 1 停用）', example: '0' }),
  beginTime: optionalText.meta({
    description: '开始时间',
    example: '2024-01-01',
  }),
  endTime: optionalText.meta({
    description: '结束时间',
    example: '2024-12-31',
  }),
});

export type RoleListQuery = z.infer<typeof roleListQuerySchema>;

export const allocatedUserQuerySchema = pageQuerySchema.extend({
  roleId: z.coerce.number().int().positive().meta({
    description: '角色 ID',
    example: 2,
  }),
  userName: optionalText.meta({ description: '登录名称', example: 'admin' }),
  phonenumber: optionalText.meta({
    description: '手机号码',
    example: '15888888888',
  }),
});

export type AllocatedUserQuery = z.infer<typeof allocatedUserQuerySchema>;

const roleFields = {
  roleName: z.string().trim().min(1).max(30).meta({
    description: '角色名称',
    example: '普通角色',
  }),
  roleKey: z.string().trim().min(1).max(100).meta({
    description: '角色权限字符',
    example: 'common',
  }),
  roleSort: z.number().int().meta({ description: '显示顺序', example: 1 }),
  dataScope: dataScopeSchema.default('1').meta(dataScopeMeta),
  deptCheckStrictly: tinyFlagSchema.default(1).meta({
    description: '部门树选择项是否关联显示（0 父子不互相关联 1 父子互相关联）',
    example: 1,
  }),
  status: z.enum(['0', '1']).meta({
    description: '角色状态（0 正常 1 停用）',
    example: '0',
  }),
  remark: z.string().trim().max(500).nullable().optional().meta({
    description: '备注',
  }),
  permissionIds: z
    .array(z.number().int().positive())
    .default([])
    .meta({ description: '权限 ID 列表', example: [1, 2] }),
};

export const createRoleSchema = z.object(roleFields);
export type CreateRole = z.infer<typeof createRoleSchema>;

export const updateRoleSchema = z.object({
  roleId: z
    .number()
    .int()
    .positive()
    .meta({ description: '角色 ID', example: 2 }),
  ...roleFields,
});
export type UpdateRole = z.infer<typeof updateRoleSchema>;

export const roleDataScopeSchema = z.object({
  roleId: z
    .number()
    .int()
    .positive()
    .meta({ description: '角色 ID', example: 2 }),
  dataScope: dataScopeSchema,
  deptCheckStrictly: tinyFlagSchema.default(1).meta({
    description: '部门树选择项是否关联显示（0 父子不互相关联 1 父子互相关联）',
    example: 1,
  }),
  deptIds: z
    .array(z.number().int().positive())
    .default([])
    .meta({
      description: '部门 ID 列表（自定义数据权限时生效）',
      example: [100, 103],
    }),
});
export type RoleDataScope = z.infer<typeof roleDataScopeSchema>;

export const roleStatusSchema = z.object({
  roleId: z
    .number()
    .int()
    .positive()
    .meta({ description: '角色 ID', example: 2 }),
  status: z.enum(['0', '1']).meta({
    description: '角色状态（0 正常 1 停用）',
    example: '0',
  }),
});
export type RoleStatus = z.infer<typeof roleStatusSchema>;

export const cancelAuthSchema = z.object({
  userId: z
    .number()
    .int()
    .positive()
    .meta({ description: '用户 ID', example: 1 }),
  roleId: z
    .number()
    .int()
    .positive()
    .meta({ description: '角色 ID', example: 2 }),
});
export type CancelAuth = z.infer<typeof cancelAuthSchema>;

export const batchAuthSchema = z.object({
  roleId: z
    .number()
    .int()
    .positive()
    .meta({ description: '角色 ID', example: 2 }),
  userIds: z
    .array(z.number().int().positive())
    .min(1)
    .meta({ description: '用户 ID 列表', example: [1, 2] }),
});
export type BatchAuth = z.infer<typeof batchAuthSchema>;

/** 角色响应。列表与下拉不含 permissionIds/deptIds；详情带上这两项 */
export const roleViewSchema = z.object({
  roleId: z.number().int().meta({ description: '角色 ID', example: 2 }),
  roleName: z.string().meta({ description: '角色名称', example: '普通角色' }),
  roleKey: z.string().meta({ description: '角色权限字符', example: 'common' }),
  isRoot: z.number().int().meta({
    description: '是否超管（0 否 1 是）',
    example: 0,
  }),
  roleSort: z.number().int().meta({ description: '显示顺序', example: 1 }),
  dataScope: z.string().meta({
    description:
      '数据范围（1 所有数据权限 2 自定义数据权限 3 本部门数据权限 4 本部门及以下数据权限 5 仅本人数据权限）',
    example: '1',
  }),
  deptCheckStrictly: z.number().int().meta({
    description: '部门树选择项是否关联显示（0 父子不互相关联 1 父子互相关联）',
    example: 1,
  }),
  status: z.string().meta({
    description: '角色状态（0 正常 1 停用）',
    example: '0',
  }),
  delFlag: z.string().meta({
    description: '删除标志（0 存在 2 删除）',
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
  remark: z.string().nullable().meta({ description: '备注' }),
  permissionIds: z
    .array(z.number().int())
    .optional()
    .meta({ description: '权限 ID 列表（详情时返回）', example: [1, 2] }),
  deptIds: z
    .array(z.number().int())
    .optional()
    .meta({ description: '部门 ID 列表（详情时返回）', example: [100, 103] }),
});

/** 授权弹窗中的角色：在角色字段上标出当前用户是否已拥有 */
export const roleFlagViewSchema = roleViewSchema.extend({
  flag: z.boolean().meta({
    description: '用户是否已拥有该角色',
    example: true,
  }),
});

/** 已分配 / 未分配用户行 */
export const allocatedUserViewSchema = z.object({
  userId: z.number().int().meta({ description: '用户 ID', example: 1 }),
  deptId: z
    .number()
    .int()
    .nullable()
    .meta({ description: '部门 ID', example: 103 }),
  deptName: z
    .string()
    .nullable()
    .meta({ description: '部门名称', example: '研发部门' }),
  userName: z.string().meta({ description: '登录名称', example: 'admin' }),
  nickName: z.string().meta({ description: '用户昵称', example: '若依' }),
  email: z.string().meta({ description: '用户邮箱', example: 'ry@qq.com' }),
  phonenumber: z
    .string()
    .meta({ description: '手机号码', example: '15888888888' }),
  status: z.string().meta({
    description: '账号状态（0 正常 1 停用）',
    example: '0',
  }),
  createTime: z.string().nullable().meta({
    description: '创建时间',
    example: dateTimeExample,
  }),
});

/** 部门树节点 */
export const deptTreeNodeSchema: z.ZodType<TreeSelect> = z.object({
  id: z.number().int().meta({ description: '部门 ID', example: 100 }),
  label: z.string().meta({ description: '部门名称', example: '若依科技' }),
  disabled: z.boolean().meta({
    description: '是否禁用（停用为 true）',
    example: false,
  }),
  children: z
    .array(z.lazy(() => deptTreeNodeSchema))
    .meta({ description: '子部门' }),
});

/**
 * 角色数据权限部门树。服务已返回 `{ code, msg, checkedKeys, depts }`，拦截器原样放行。
 */
export const roleDeptTreeResultSchema = ajaxOkSchema.extend({
  checkedKeys: z.array(z.number().int()).meta({
    description: '已勾选的部门 ID（父子关联时不含作为父节点的已选部门）',
    example: [103, 104],
  }),
  depts: z.array(deptTreeNodeSchema).meta({ description: '部门树' }),
});
