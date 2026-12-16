import { z } from 'zod';
import { optionalText } from '../../../common/schemas/ids.js';
import { pageQuerySchema } from '../../../common/schemas/page.query.js';

export const userListQuerySchema = pageQuerySchema.extend({
  userName: optionalText,
  phonenumber: optionalText,
  status: z.enum(['0', '1']).optional(),
  deptId: z.preprocess(
    (value) => (value === '' || value == null ? undefined : value),
    z.coerce.number().int().positive().optional(),
  ),
  beginTime: optionalText,
  endTime: optionalText,
});

export type UserListQuery = z.infer<typeof userListQuerySchema>;

export const deptTreeQuerySchema = z.object({
  deptName: optionalText,
  status: z.enum(['0', '1']).optional(),
});

export type DeptTreeQuery = z.infer<typeof deptTreeQuerySchema>;

const userFields = {
  deptId: z.number().int().positive().nullable().optional(),
  userName: z.string().trim().min(1).max(30),
  nickName: z.string().trim().min(1).max(30),
  email: z.string().trim().max(50).default(''),
  phonenumber: z.string().trim().max(11).default(''),
  sex: z.enum(['0', '1', '2']).default('0'),
  status: z.enum(['0', '1']).default('0'),
  remark: z.string().trim().max(500).nullable().optional(),
  roleIds: z.array(z.number().int().positive()).default([]),
  postIds: z.array(z.number().int().positive()).default([]),
};

export const createUserSchema = z.object({
  ...userFields,
  password: z.string().min(1).max(100),
});
export type CreateUser = z.infer<typeof createUserSchema>;

export const updateUserSchema = z.object({
  userId: z.number().int().positive(),
  ...userFields,
  password: z.string().min(1).max(100).optional(),
});
export type UpdateUser = z.infer<typeof updateUserSchema>;

export const userStatusSchema = z.object({
  userId: z.number().int().positive(),
  status: z.enum(['0', '1']),
});
export type UserStatus = z.infer<typeof userStatusSchema>;

export const resetPasswordSchema = z.object({
  userId: z.number().int().positive(),
  password: z.string().min(1).max(100),
});
export type ResetPassword = z.infer<typeof resetPasswordSchema>;

export const assignRoleSchema = z.object({
  userId: z.number().int().positive(),
  roleIds: z.array(z.number().int().positive()).default([]),
});
export type AssignRole = z.infer<typeof assignRoleSchema>;

export const updateProfileSchema = z.object({
  nickName: z.string().trim().min(1).max(30),
  email: z.string().trim().max(50).default(''),
  phonenumber: z.string().trim().max(11).default(''),
  sex: z.enum(['0', '1', '2']).default('0'),
});
export type UpdateProfile = z.infer<typeof updateProfileSchema>;

export const updatePwdSchema = z.object({
  oldPassword: z.string().min(1).max(100),
  newPassword: z.string().min(5).max(100),
});
export type UpdatePwd = z.infer<typeof updatePwdSchema>;

/** 用户导入：multipart 字段 updateSupport */
export const importUserBodySchema = z.object({
  updateSupport: z
    .preprocess(
      (value) => {
        if (value === true || value === 'true' || value === '1') {
          return true;
        }
        if (value === false || value === 'false' || value === '0' || value == null || value === '') {
          return false;
        }
        return value;
      },
      z.boolean(),
    )
    .optional()
    .default(false),
});
export type ImportUserBody = z.infer<typeof importUserBodySchema>;
