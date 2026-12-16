import { z } from 'zod';
import { optionalText, tinyFlagSchema } from '../../../common/schemas/ids.js';

export const routeListQuerySchema = z.object({
  title: optionalText,
  routeType: z.enum(['group', 'page', 'link']).optional(),
  status: z.enum(['0', '1']).optional(),
});

export type RouteListQuery = z.infer<typeof routeListQuerySchema>;

const routeFields = {
  parentId: z.number().int().min(0).default(0),
  routeType: z.enum(['group', 'page', 'link']),
  name: z.string().trim().min(1).max(100),
  path: z.string().trim().max(200).default(''),
  component: z.string().trim().max(255).nullable().optional(),
  title: z.string().trim().min(1).max(50),
  icon: z.string().trim().max(100).default(''),
  orderNum: z.number().int().default(0),
  hideInMenu: tinyFlagSchema.default(0),
  permissionId: z.number().int().positive().nullable().optional(),
  status: z.enum(['0', '1']).default('0'),
};

export const createRouteSchema = z.object(routeFields);

export type CreateRoute = z.infer<typeof createRouteSchema>;

export const updateRouteSchema = z.object({
  routeId: z.number().int().positive(),
  ...routeFields,
});

export type UpdateRoute = z.infer<typeof updateRouteSchema>;

export const updateRouteSortSchema = z
  .object({
    routeIds: z.string().trim().min(1),
    orderNums: z.string().trim().min(1),
  })
  .transform((value, ctx) => {
    const routeIds = value.routeIds.split(',').map((part) => Number(part.trim()));
    const orderNums = value.orderNums.split(',').map((part) => Number(part.trim()));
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
