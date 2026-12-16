import { z, type ZodType } from 'zod';

const codeField = z
  .number()
  .int()
  .meta({ description: '业务码，成功为 0', example: 0 });
const msgField = z
  .string()
  .meta({ description: '提示信息', example: '操作成功' });

/** 仅含 code/msg 的成功响应（无 data） */
export const ajaxOkSchema = z.object({
  code: codeField,
  msg: msgField,
});

/** 普通成功：`{ code, msg, data }` */
export function ajaxResultSchema<T extends ZodType>(dataSchema: T) {
  return z.object({
    code: codeField,
    msg: msgField,
    data: dataSchema.meta({ description: '业务数据' }),
  });
}

/** 分页列表：`{ code, msg, rows, total }` */
export function tableResultSchema<T extends ZodType>(rowSchema: T) {
  return z.object({
    code: codeField,
    msg: z.string().meta({ description: '提示信息', example: '查询成功' }),
    rows: z.array(rowSchema).meta({ description: '当前页数据' }),
    total: z.number().int().meta({ description: '总条数', example: 100 }),
  });
}
