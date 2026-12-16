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
