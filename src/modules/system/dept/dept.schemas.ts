import { z } from 'zod';
import { optionalText } from '../../../common/schemas/ids.js';

export const deptListQuerySchema = z.object({
  deptName: optionalText.meta({ description: '部门名称', example: '研发部门' }),
  status: z
    .enum(['0', '1'])
    .optional()
    .meta({ description: '状态（0正常 1停用）', example: '0' }),
});

export type DeptListQuery = z.infer<typeof deptListQuerySchema>;

const deptFields = {
  parentId: z
    .number()
    .int()
    .min(0)
    .meta({ description: '父部门 ID，根节点为 0', example: 0 }),
  deptName: z
    .string()
    .trim()
    .min(1)
    .max(30)
    .meta({ description: '部门名称', example: '研发部门' }),
  orderNum: z.number().int().meta({ description: '显示顺序', example: 0 }),
  leader: z
    .string()
    .trim()
    .max(20)
    .nullable()
    .optional()
    .meta({ description: '负责人', example: '若依' }),
  phone: z
    .string()
    .trim()
    .max(11)
    .nullable()
    .optional()
    .meta({ description: '联系电话', example: '15888888888' }),
  email: z
    .string()
    .trim()
    .max(50)
    .nullable()
    .optional()
    .meta({ description: '邮箱', example: 'ry@qq.com' }),
  status: z
    .enum(['0', '1'])
    .default('0')
    .meta({ description: '状态（0正常 1停用）', example: '0' }),
};

export const createDeptSchema = z.object(deptFields);
export type CreateDept = z.infer<typeof createDeptSchema>;

export const updateDeptSchema = z.object({
  deptId: z
    .number()
    .int()
    .positive()
    .meta({ description: '部门 ID', example: 1 }),
  ...deptFields,
});
export type UpdateDept = z.infer<typeof updateDeptSchema>;

export const updateDeptSortSchema = z
  .object({
    deptIds: z
      .string()
      .trim()
      .min(1)
      .meta({ description: '部门 ID，逗号分隔', example: '1,2,3' }),
    orderNums: z.string().trim().min(1).meta({
      description: '显示顺序，逗号分隔，与部门 ID 一一对应',
      example: '1,2,3',
    }),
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

/** 部门响应 */
export const deptViewSchema = z.object({
  deptId: z.number().int().meta({ description: '部门 ID', example: 1 }),
  parentId: z
    .number()
    .int()
    .meta({ description: '父部门 ID，根节点为 0', example: 0 }),
  ancestors: z.string().meta({ description: '祖级列表', example: '0,100' }),
  deptName: z.string().meta({ description: '部门名称', example: '研发部门' }),
  orderNum: z.number().int().meta({ description: '显示顺序', example: 0 }),
  leader: z
    .string()
    .nullable()
    .meta({ description: '负责人', example: '若依' }),
  phone: z
    .string()
    .nullable()
    .meta({ description: '联系电话', example: '15888888888' }),
  email: z
    .string()
    .nullable()
    .meta({ description: '邮箱', example: 'ry@qq.com' }),
  status: z
    .enum(['0', '1'])
    .meta({ description: '状态（0正常 1停用）', example: '0' }),
  delFlag: z
    .enum(['0', '2'])
    .meta({ description: '删除标志（0存在 2删除）', example: '0' }),
  createBy: z.string().meta({ description: '创建者', example: 'admin' }),
  createTime: z
    .string()
    .nullable()
    .meta({ description: '创建时间', example: '2024-01-01 12:00:00' }),
  updateBy: z.string().meta({ description: '更新者', example: 'admin' }),
  updateTime: z
    .string()
    .nullable()
    .meta({ description: '更新时间', example: '2024-01-01 12:00:00' }),
});
