import { z } from 'zod';

export const permissionListQuerySchema = z.object({
  code: z
    .string()
    .optional()
    .meta({ description: '权限编码', example: 'system:user:list' })
    .transform((value) => {
      const trimmed = value?.trim();
      return trimmed ? trimmed : undefined;
    }),
  name: z
    .string()
    .optional()
    .meta({ description: '权限名称', example: '用户列表' })
    .transform((value) => {
      const trimmed = value?.trim();
      return trimmed ? trimmed : undefined;
    }),
  status: z
    .enum(['0', '1'])
    .optional()
    .meta({ description: '状态（0正常 1停用）', example: '0' }),
});

export type PermissionListQuery = z.infer<typeof permissionListQuerySchema>;

export const createPermissionSchema = z.object({
  code: z
    .string()
    .trim()
    .min(1)
    .max(100)
    .meta({ description: '权限编码', example: 'system:user:list' }),
  name: z
    .string()
    .trim()
    .min(1)
    .max(50)
    .meta({ description: '权限名称', example: '用户列表' }),
  status: z
    .enum(['0', '1'])
    .default('0')
    .meta({ description: '状态（0正常 1停用）', example: '0' }),
});

export type CreatePermission = z.infer<typeof createPermissionSchema>;

export const updatePermissionSchema = z.object({
  permissionId: z
    .number()
    .int()
    .positive()
    .meta({ description: '权限 ID', example: 1 }),
  code: z
    .string()
    .trim()
    .min(1)
    .max(100)
    .meta({ description: '权限编码', example: 'system:user:list' }),
  name: z
    .string()
    .trim()
    .min(1)
    .max(50)
    .meta({ description: '权限名称', example: '用户列表' }),
  status: z
    .enum(['0', '1'])
    .meta({ description: '状态（0正常 1停用）', example: '0' }),
});

export type UpdatePermission = z.infer<typeof updatePermissionSchema>;

/** 覆盖角色拥有的权限。空数组表示清空。 */
export const assignRolePermissionSchema = z.object({
  roleId: z
    .number()
    .int()
    .positive()
    .meta({ description: '角色 ID', example: 2 }),
  permissionIds: z
    .array(z.number().int().positive())
    .default([])
    .meta({ description: '权限 ID 列表', example: [1, 2] }),
});

export type AssignRolePermission = z.infer<typeof assignRolePermissionSchema>;

/** 权限响应 */
export const permissionViewSchema = z.object({
  permissionId: z.number().int().meta({ description: '权限 ID', example: 1 }),
  code: z
    .string()
    .meta({ description: '权限编码', example: 'system:user:list' }),
  name: z.string().meta({ description: '权限名称', example: '用户列表' }),
  status: z
    .enum(['0', '1'])
    .meta({ description: '状态（0正常 1停用）', example: '0' }),
});
