import { z } from 'zod';
import { optionalText } from '../../../common/schemas/ids.js';
import { pageQuerySchema } from '../../../common/schemas/page.query.js';

const businessTypeDescription =
  '业务类型（0 其它 1 新增 2 修改 3 删除 4 授权 5 导出 6 导入 7 强退 8 生成代码 9 清空数据）';

function optionalInt(description: string, example: number) {
  return z
    .preprocess(
      (value) => (value === '' || value == null ? undefined : value),
      z.coerce.number().int().optional(),
    )
    .meta({ description, example });
}

const businessTypesSchema = z
  .preprocess((value) => {
    if (value == null || value === '') {
      return undefined;
    }
    if (Array.isArray(value)) {
      return value.map((item) => Number(item));
    }
    if (typeof value === 'string') {
      return value.split(',').map((part) => Number(part.trim()));
    }
    return [Number(value)];
  }, z.array(z.number().int()).optional())
  .meta({
    description: `${businessTypeDescription}，多个用逗号分隔`,
    example: [1, 2],
  });

export const operLogListQuerySchema = pageQuerySchema.extend({
  title: optionalText.meta({ description: '操作模块', example: '用户管理' }),
  operName: optionalText.meta({ description: '操作人员', example: 'admin' }),
  businessType: optionalInt(businessTypeDescription, 1),
  businessTypes: businessTypesSchema,
  status: optionalInt('操作状态（0 正常 1 异常）', 0),
  beginTime: optionalText.meta({
    description: '开始时间',
    example: '2024-01-01',
  }),
  endTime: optionalText.meta({
    description: '结束时间',
    example: '2024-12-31',
  }),
});

export type OperLogListQuery = z.infer<typeof operLogListQuerySchema>;

/** 操作日志响应 */
export const operLogViewSchema = z.object({
  operId: z.number().int().meta({ description: '日志主键', example: 1 }),
  title: z.string().meta({ description: '操作模块', example: '用户管理' }),
  businessType: z.number().int().meta({
    description: businessTypeDescription,
    example: 1,
  }),
  method: z.string().meta({
    description: '请求方法',
    example: 'UserController.create',
  }),
  requestMethod: z.string().meta({ description: '请求方式', example: 'POST' }),
  operatorType: z.number().int().meta({
    description: '操作类别（0 其它 1 后台用户 2 手机端用户）',
    example: 1,
  }),
  operName: z.string().meta({ description: '操作人员', example: 'admin' }),
  deptName: z.string().meta({ description: '部门名称', example: '研发部门' }),
  operUrl: z.string().meta({
    description: '请求地址',
    example: '/system/user',
  }),
  operIp: z.string().meta({ description: '操作地址', example: '127.0.0.1' }),
  operLocation: z.string().meta({ description: '操作地点', example: '内网IP' }),
  operParam: z.string().meta({ description: '请求参数', example: '{}' }),
  jsonResult: z.string().meta({
    description: '返回参数',
    example: '{"code":0,"msg":"操作成功"}',
  }),
  status: z.number().int().meta({
    description: '操作状态（0 正常 1 异常）',
    example: 0,
  }),
  errorMsg: z.string().meta({ description: '错误消息', example: '' }),
  operTime: z.string().nullable().meta({
    description: '操作时间',
    example: '2024-01-01 12:00:00',
  }),
  costTime: z
    .number()
    .int()
    .meta({ description: '消耗时间（毫秒）', example: 12 }),
});
