import { z } from 'zod';

export const permissionListQuerySchema = z.object({
  code: z
    .string()
    .optional()
    .transform((value) => {
      const trimmed = value?.trim();
      return trimmed ? trimmed : undefined;
    }),
  name: z
    .string()
    .optional()
    .transform((value) => {
      const trimmed = value?.trim();
      return trimmed ? trimmed : undefined;
    }),
  status: z.enum(['0', '1']).optional(),
});

export type PermissionListQuery = z.infer<typeof permissionListQuerySchema>;

export const createPermissionSchema = z.object({
  code: z.string().trim().min(1).max(100),
  name: z.string().trim().min(1).max(50),
  status: z.enum(['0', '1']).default('0'),
});

export type CreatePermission = z.infer<typeof createPermissionSchema>;

export const updatePermissionSchema = z.object({
  permissionId: z.number().int().positive(),
  code: z.string().trim().min(1).max(100),
  name: z.string().trim().min(1).max(50),
  status: z.enum(['0', '1']),
});

export type UpdatePermission = z.infer<typeof updatePermissionSchema>;
