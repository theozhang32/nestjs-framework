import { z } from 'zod';
import { optionalText } from '../../../common/schemas/ids.js';

export const deptListQuerySchema = z.object({
  deptName: optionalText,
  status: z.enum(['0', '1']).optional(),
});

export type DeptListQuery = z.infer<typeof deptListQuerySchema>;

const deptFields = {
  parentId: z.number().int().min(0),
  deptName: z.string().trim().min(1).max(30),
  orderNum: z.number().int(),
  leader: z.string().trim().max(20).nullable().optional(),
  phone: z.string().trim().max(11).nullable().optional(),
  email: z.string().trim().max(50).nullable().optional(),
  status: z.enum(['0', '1']).default('0'),
};

export const createDeptSchema = z.object(deptFields);
export type CreateDept = z.infer<typeof createDeptSchema>;

export const updateDeptSchema = z.object({
  deptId: z.number().int().positive(),
  ...deptFields,
});
export type UpdateDept = z.infer<typeof updateDeptSchema>;

export const updateDeptSortSchema = z
  .object({
    deptIds: z.string().trim().min(1),
    orderNums: z.string().trim().min(1),
  })
  .transform((value, ctx) => {
    const deptIds = value.deptIds.split(',').map((part) => Number(part.trim()));
    const orderNums = value.orderNums
      .split(',')
      .map((part) => Number(part.trim()));
    if (
      deptIds.length !== orderNums.length ||
      deptIds.some((id) => !Number.isInteger(id) || id <= 0) ||
      orderNums.some((order) => !Number.isInteger(order))
    ) {
      ctx.addIssue({ code: 'custom', message: '部门排序参数不正确' });
      return z.NEVER;
    }
    return deptIds.map((deptId, index) => ({
      deptId,
      orderNum: orderNums[index] ?? 0,
    }));
  });

export type UpdateDeptSort = z.infer<typeof updateDeptSortSchema>;
