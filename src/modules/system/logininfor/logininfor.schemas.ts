import { z } from 'zod';
import { optionalText } from '../../../common/schemas/ids.js';
import { pageQuerySchema } from '../../../common/schemas/page.query.js';

export const logininforListQuerySchema = pageQuerySchema.extend({
  ipaddr: optionalText,
  userName: optionalText,
  status: z.enum(['0', '1']).optional(),
  beginTime: optionalText,
  endTime: optionalText,
});

export type LogininforListQuery = z.infer<typeof logininforListQuerySchema>;
