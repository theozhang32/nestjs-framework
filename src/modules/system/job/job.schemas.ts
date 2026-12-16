import { z } from 'zod';
import { optionalText } from '../../../common/schemas/ids.js';
import { pageQuerySchema } from '../../../common/schemas/page.query.js';

const optionalStatus = z.preprocess(
  (value) => (value === '' || value == null ? undefined : value),
  z.enum(['0', '1']).optional(),
);

const jobListFields = {
  jobName: optionalText,
  jobGroup: optionalText,
  status: optionalStatus,
  invokeTarget: optionalText,
};

export const jobListQuerySchema = pageQuerySchema.extend(jobListFields);
export type JobListQuery = z.infer<typeof jobListQuerySchema>;

export const jobLogListQuerySchema = pageQuerySchema.extend({
  ...jobListFields,
  beginTime: optionalText,
  endTime: optionalText,
});
export type JobLogListQuery = z.infer<typeof jobLogListQuerySchema>;

const jobFields = {
  jobName: z.string().trim().min(1).max(64),
  jobGroup: z.string().trim().min(1).max(64).default('DEFAULT'),
  invokeTarget: z.string().trim().min(1).max(500),
  cronExpression: z.string().trim().min(1).max(255),
  misfirePolicy: z.enum(['0', '1', '2', '3']).default('3'),
  concurrent: z.enum(['0', '1']).default('1'),
  remark: z.string().trim().max(500).nullable().optional(),
};

export const createJobSchema = z.object(jobFields);
export type CreateJob = z.infer<typeof createJobSchema>;

export const updateJobSchema = z.object({
  jobId: z.number().int().positive(),
  status: z.enum(['0', '1']),
  ...jobFields,
});
export type UpdateJob = z.infer<typeof updateJobSchema>;

export const changeJobStatusSchema = z.object({
  jobId: z.number().int().positive(),
  status: z.enum(['0', '1']),
});
export type ChangeJobStatus = z.infer<typeof changeJobStatusSchema>;

export const runJobSchema = z.object({
  jobId: z.number().int().positive(),
  jobGroup: z.string().trim().max(64).optional(),
});
export type RunJob = z.infer<typeof runJobSchema>;
