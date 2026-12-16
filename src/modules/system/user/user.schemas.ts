import { z } from 'zod';
import { optionalText } from '../../../common/schemas/ids.js';
import { pageQuerySchema } from '../../../common/schemas/page.query.js';
import { binaryFileProperty } from '../../../common/schemas/swagger-multipart.js';
import { ajaxOkSchema } from '../../../common/schemas/swagger-response.js';
import type { TreeSelect } from '../../../common/tree.js';
import { roleFlagViewSchema } from '../role/role.schemas.js';

const dateTimeExample = '2024-01-01 12:00:00';

export const userListQuerySchema = pageQuerySchema.extend({
  userName: optionalText.meta({ description: '登录名称', example: 'admin' }),
  phonenumber: optionalText.meta({
    description: '手机号码',
    example: '15888888888',
  }),
  status: z
    .enum(['0', '1'])
    .optional()
    .meta({ description: '账号状态（0 正常 1 停用）', example: '0' }),
  deptId: z
    .preprocess(
      (value) => (value === '' || value == null ? undefined : value),
      z.coerce.number().int().positive().optional(),
    )
    .meta({ description: '部门 ID', example: 103 }),
  beginTime: optionalText.meta({
    description: '开始时间',
    example: '2024-01-01',
  }),
  endTime: optionalText.meta({
    description: '结束时间',
    example: '2024-12-31',
  }),
});

export type UserListQuery = z.infer<typeof userListQuerySchema>;

export const deptTreeQuerySchema = z.object({
  deptName: optionalText.meta({ description: '部门名称', example: '研发部门' }),
  status: z
    .enum(['0', '1'])
    .optional()
    .meta({ description: '部门状态（0 正常 1 停用）', example: '0' }),
});

export type DeptTreeQuery = z.infer<typeof deptTreeQuerySchema>;

const userFields = {
  deptId: z
    .number()
    .int()
    .positive()
    .nullable()
    .optional()
    .meta({ description: '部门 ID', example: 103 }),
  userName: z.string().trim().min(1).max(30).meta({
    description: '登录名称',
    example: 'admin',
  }),
  nickName: z.string().trim().min(1).max(30).meta({
    description: '用户昵称',
    example: '若依',
  }),
  email: z.string().trim().max(50).default('').meta({
    description: '用户邮箱',
    example: 'ry@qq.com',
  }),
  phonenumber: z.string().trim().max(11).default('').meta({
    description: '手机号码',
    example: '15888888888',
  }),
  sex: z.enum(['0', '1', '2']).default('0').meta({
    description: '用户性别（0 男 1 女 2 未知）',
    example: '0',
  }),
  status: z.enum(['0', '1']).default('0').meta({
    description: '账号状态（0 正常 1 停用）',
    example: '0',
  }),
  remark: z.string().trim().max(500).nullable().optional().meta({
    description: '备注',
  }),
  roleIds: z
    .array(z.number().int().positive())
    .default([])
    .meta({ description: '角色 ID 列表', example: [2] }),
  postIds: z
    .array(z.number().int().positive())
    .default([])
    .meta({ description: '岗位 ID 列表', example: [1] }),
};

export const createUserSchema = z.object({
  ...userFields,
  password: z.string().min(1).max(100).meta({
    description: '登录密码',
    example: 'admin123',
  }),
});
export type CreateUser = z.infer<typeof createUserSchema>;

export const updateUserSchema = z.object({
  userId: z
    .number()
    .int()
    .positive()
    .meta({ description: '用户 ID', example: 1 }),
  ...userFields,
  password: z.string().min(1).max(100).optional().meta({
    description: '登录密码，不传则不修改',
    example: 'admin123',
  }),
});
export type UpdateUser = z.infer<typeof updateUserSchema>;

export const userStatusSchema = z.object({
  userId: z
    .number()
    .int()
    .positive()
    .meta({ description: '用户 ID', example: 1 }),
  status: z.enum(['0', '1']).meta({
    description: '账号状态（0 正常 1 停用）',
    example: '0',
  }),
});
export type UserStatus = z.infer<typeof userStatusSchema>;

export const resetPasswordSchema = z.object({
  userId: z
    .number()
    .int()
    .positive()
    .meta({ description: '用户 ID', example: 1 }),
  password: z.string().min(1).max(100).meta({
    description: '新密码',
    example: 'admin123',
  }),
});
export type ResetPassword = z.infer<typeof resetPasswordSchema>;

export const assignRoleSchema = z.object({
  userId: z
    .number()
    .int()
    .positive()
    .meta({ description: '用户 ID', example: 1 }),
  roleIds: z
    .array(z.number().int().positive())
    .default([])
    .meta({ description: '角色 ID 列表', example: [2] }),
});
export type AssignRole = z.infer<typeof assignRoleSchema>;

export const updateProfileSchema = z.object({
  nickName: z.string().trim().min(1).max(30).meta({
    description: '用户昵称',
    example: '若依',
  }),
  email: z.string().trim().max(50).default('').meta({
    description: '用户邮箱',
    example: 'ry@qq.com',
  }),
  phonenumber: z.string().trim().max(11).default('').meta({
    description: '手机号码',
    example: '15888888888',
  }),
  sex: z.enum(['0', '1', '2']).default('0').meta({
    description: '用户性别（0 男 1 女 2 未知）',
    example: '0',
  }),
});
export type UpdateProfile = z.infer<typeof updateProfileSchema>;

export const updatePwdSchema = z.object({
  oldPassword: z.string().min(1).max(100).meta({
    description: '旧密码',
    example: 'admin123',
  }),
  newPassword: z.string().min(5).max(100).meta({
    description: '新密码',
    example: 'admin456',
  }),
});
export type UpdatePwd = z.infer<typeof updatePwdSchema>;

/** 用户导入：multipart 字段 updateSupport */
export const importUserBodySchema = z.object({
  updateSupport: z
    .preprocess((value) => {
      if (value === true || value === 'true' || value === '1') {
        return true;
      }
      if (
        value === false ||
        value === 'false' ||
        value === '0' ||
        value == null ||
        value === ''
      ) {
        return false;
      }
      return value;
    }, z.boolean())
    .optional()
    .default(false)
    .meta({ description: '是否更新已存在的用户', example: false }),
});
export type ImportUserBody = z.infer<typeof importUserBodySchema>;

/** 用户导入 multipart body（字段名 `file` + `updateSupport`） */
export const importUserBodyOpenApi = {
  type: 'object' as const,
  required: ['file'],
  properties: {
    file: binaryFileProperty('用户导入 Excel 文件'),
    updateSupport: {
      type: 'boolean' as const,
      description: '是否更新已存在的用户',
      example: false,
    },
  },
};

/** 头像上传 multipart body（字段名 `avatarfile`） */
export const avatarUploadBodyOpenApi = {
  type: 'object' as const,
  required: ['avatarfile'],
  properties: {
    avatarfile: binaryFileProperty('头像图片文件'),
  },
};

/** 用户所属部门摘要 */
export const deptBriefSchema = z.object({
  deptId: z.number().int().meta({ description: '部门 ID', example: 103 }),
  deptName: z.string().meta({ description: '部门名称', example: '研发部门' }),
  leader: z
    .string()
    .nullable()
    .meta({ description: '负责人', example: '若依' }),
});

/** 用户关联角色摘要 */
export const roleBriefSchema = z.object({
  roleId: z.number().int().meta({ description: '角色 ID', example: 2 }),
  roleName: z.string().meta({ description: '角色名称', example: '普通角色' }),
  roleKey: z.string().meta({ description: '角色权限字符', example: 'common' }),
  isRoot: z.number().int().meta({
    description: '是否超管（0 否 1 是）',
    example: 0,
  }),
  status: z.string().meta({
    description: '角色状态（0 正常 1 停用）',
    example: '0',
  }),
});

/** 用户关联岗位摘要 */
export const postBriefSchema = z.object({
  postId: z.number().int().meta({ description: '岗位 ID', example: 1 }),
  postCode: z.string().meta({ description: '岗位编码', example: 'ceo' }),
  postName: z.string().meta({ description: '岗位名称', example: '董事长' }),
  postSort: z.number().int().meta({ description: '显示顺序', example: 1 }),
  status: z.string().meta({
    description: '岗位状态（0 正常 1 停用）',
    example: '0',
  }),
});

/** 用户响应。列表不含 roles/posts；详情与个人中心带上这两项 */
export const userViewSchema = z.object({
  userId: z.number().int().meta({ description: '用户 ID', example: 1 }),
  deptId: z
    .number()
    .int()
    .nullable()
    .meta({ description: '部门 ID', example: 103 }),
  userName: z.string().meta({ description: '登录名称', example: 'admin' }),
  nickName: z.string().meta({ description: '用户昵称', example: '若依' }),
  userType: z.string().meta({
    description: '用户类型（00 系统用户）',
    example: '00',
  }),
  email: z.string().meta({ description: '用户邮箱', example: 'ry@qq.com' }),
  phonenumber: z
    .string()
    .meta({ description: '手机号码', example: '15888888888' }),
  sex: z.string().meta({
    description: '用户性别（0 男 1 女 2 未知）',
    example: '0',
  }),
  avatar: z.string().meta({
    description: '头像地址',
    example: '/profile/avatar/2024/01/01/a.png',
  }),
  status: z.string().meta({
    description: '账号状态（0 正常 1 停用）',
    example: '0',
  }),
  delFlag: z.string().meta({
    description: '删除标志（0 存在 2 删除）',
    example: '0',
  }),
  loginIp: z
    .string()
    .meta({ description: '最后登录 IP', example: '127.0.0.1' }),
  loginDate: z.string().nullable().meta({
    description: '最后登录时间',
    example: dateTimeExample,
  }),
  pwdUpdateDate: z.string().nullable().meta({
    description: '密码最后更新时间',
    example: dateTimeExample,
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
  dept: deptBriefSchema
    .nullable()
    .meta({ description: '所属部门，未分配时为 null' }),
  roles: z
    .array(roleBriefSchema)
    .optional()
    .meta({ description: '已分配角色（详情时返回）' }),
  posts: z
    .array(postBriefSchema)
    .optional()
    .meta({ description: '已分配岗位（详情时返回）' }),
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
 * 新增用户表单。服务已返回 `{ code, msg, roles, posts }`，拦截器原样放行。
 */
export const userFormResultSchema = ajaxOkSchema.extend({
  roles: z.array(roleBriefSchema).meta({ description: '可分配角色' }),
  posts: z.array(postBriefSchema).meta({ description: '岗位选项' }),
});

/** 用户详情：在表单选项上附带用户、已选角色和岗位 */
export const userDetailResultSchema = userFormResultSchema.extend({
  data: userViewSchema.meta({ description: '用户详情' }),
  roleIds: z
    .array(z.number().int())
    .meta({ description: '已分配角色 ID', example: [2] }),
  postIds: z
    .array(z.number().int())
    .meta({ description: '已分配岗位 ID', example: [1] }),
});

/** 用户授权角色弹窗：`{ code, msg, user, roles }`，roles.flag 表示是否已分配 */
export const userAuthRoleResultSchema = ajaxOkSchema.extend({
  user: userViewSchema.meta({ description: '用户信息' }),
  roles: z
    .array(roleFlagViewSchema)
    .meta({ description: '可授权角色（flag 表示是否已分配）' }),
});

/** 个人中心：`{ code, msg, data, roleGroup, postGroup }` */
export const userProfileResultSchema = ajaxOkSchema.extend({
  data: userViewSchema.meta({ description: '个人信息' }),
  roleGroup: z.string().meta({
    description: '所属角色组，角色名称逗号分隔',
    example: '超级管理员,普通角色',
  }),
  postGroup: z.string().meta({
    description: '所属岗位组，岗位名称逗号分隔',
    example: '董事长,项目经理',
  }),
});

/** 上传头像：`{ code, msg, imgUrl }` */
export const avatarResultSchema = ajaxOkSchema.extend({
  imgUrl: z.string().meta({
    description: '头像访问路径',
    example: '/profile/avatar/2024/01/01/a.png',
  }),
});
