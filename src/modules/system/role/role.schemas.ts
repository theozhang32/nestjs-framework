import { z } from 'zod';
import { optionalText, tinyFlagSchema } from '../../../common/schemas/ids.js';
import { pageQuerySchema } from '../../../common/schemas/page.query.js';

const dataScopeSchema = z.enum(['1', '2', '3', '4', '5']);

export const roleListQuerySchema = pageQuerySchema.extend({
  roleName: optionalText,
  roleKey: optionalText,
  status: z.enum(['0', '1']).optional(),
  beginTime: optionalText,
  endTime: optionalText,
});

export type RoleListQuery = z.infer<typeof roleListQuerySchema>;

export const allocatedUserQuerySchema = pageQuerySchema.extend({
  roleId: z.coerce.number().int().positive(),
  userName: optionalText,
  phonenumber: optionalText,
});

export type AllocatedUserQuery = z.infer<typeof allocatedUserQuerySchema>;

const roleFields = {
  roleName: z.string().trim().min(1).max(30),
  roleKey: z.string().trim().min(1).max(100),
  roleSort: z.number().int(),
  dataScope: dataScopeSchema.default('1'),
  deptCheckStrictly: tinyFlagSchema.default(1),
  status: z.enum(['0', '1']),
  remark: z.string().trim().max(500).nullable().optional(),
  permissionIds: z.array(z.number().int().positive()).default([]),
};

export const createRoleSchema = z.object(roleFields);
export type CreateRole = z.infer<typeof createRoleSchema>;

export const updateRoleSchema = z.object({
  roleId: z.number().int().positive(),
  ...roleFields,
});
export type UpdateRole = z.infer<typeof updateRoleSchema>;

export const roleDataScopeSchema = z.object({
  roleId: z.number().int().positive(),
  dataScope: dataScopeSchema,
  deptCheckStrictly: tinyFlagSchema.default(1),
  deptIds: z.array(z.number().int().positive()).default([]),
});
export type RoleDataScope = z.infer<typeof roleDataScopeSchema>;

export const roleStatusSchema = z.object({
  roleId: z.number().int().positive(),
  status: z.enum(['0', '1']),
});
export type RoleStatus = z.infer<typeof roleStatusSchema>;

export const cancelAuthSchema = z.object({
  userId: z.number().int().positive(),
  roleId: z.number().int().positive(),
});
export type CancelAuth = z.infer<typeof cancelAuthSchema>;

export const batchAuthSchema = z.object({
  roleId: z.number().int().positive(),
  userIds: z.array(z.number().int().positive()).min(1),
});
export type BatchAuth = z.infer<typeof batchAuthSchema>;
