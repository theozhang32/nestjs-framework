import { z } from 'zod';

/** 启动时校验的环境变量；缺必填项则进程起不来 */
export const envSchema = z.object({
  PORT: z.coerce.number().int().positive().default(3000),
  DATABASE_URL: z.string().min(1),
  REDIS_URL: z.string().min(1),
  JWT_SECRET: z.string().min(1),
  JWT_EXPIRE_MINUTES: z.coerce.number().int().positive().default(30),
  UPLOAD_DIR: z.string().min(1).default('./upload'),
  /** 验证码开关默认值；业务侧后续可读 sys_config，此处作启动默认 */
  CAPTCHA_ENABLED: z.stringbool().default(true),
  LOG_LEVEL: z.string().optional(),
});

export type Env = z.infer<typeof envSchema>;
