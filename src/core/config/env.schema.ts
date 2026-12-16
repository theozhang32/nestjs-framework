import { z } from 'zod';

/** 启动时校验的环境变量；缺必填项则进程起不来 */
export const envSchema = z.object({
  PORT: z.coerce.number().int().positive().default(3000),
  DATABASE_URL: z.string().min(1),
  REDIS_URL: z.string().min(1),
  /** HS256 至少 32 字节；@nestjs/authentication 启动时也会校验 */
  JWT_SECRET: z.string().min(32),
  JWT_EXPIRE_MINUTES: z.coerce.number().int().positive().default(30),
  /** 登录密码错误锁定阈值 */
  LOGIN_MAX_RETRY: z.coerce.number().int().positive().default(5),
  UPLOAD_DIR: z.string().min(1).default('./upload'),
  /** 对外站点根地址，用于拼接上传文件 url（如 http://localhost:3000） */
  APP_URL: z.string().min(1).default('http://localhost:3000'),
  /** 验证码开关默认值；业务侧后续可读 sys_config，此处作启动默认 */
  CAPTCHA_ENABLED: z.stringbool().default(true),
  LOG_LEVEL: z.string().optional(),
});

export type Env = z.infer<typeof envSchema>;
