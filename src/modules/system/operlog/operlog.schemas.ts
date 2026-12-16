import { z } from 'zod';
import { optionalText } from '../../../common/schemas/ids.js';
import { pageQuerySchema } from '../../../common/schemas/page.query.js';

const optionalInt = z.preprocess(
  (value) => (value === '' || value == null ? undefined : value),
  z.coerce.number().int().optional(),
);

const businessTypesSchema = z.preprocess((value) => {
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
}, z.array(z.number().int()).optional());

export const operLogListQuerySchema = pageQuerySchema.extend({
  title: optionalText,
  operName: optionalText,
  businessType: optionalInt,
  businessTypes: businessTypesSchema,
  status: optionalInt,
  beginTime: optionalText,
  endTime: optionalText,
});

export type OperLogListQuery = z.infer<typeof operLogListQuerySchema>;
