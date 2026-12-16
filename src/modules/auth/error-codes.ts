import { ErrorCode } from '../../common/errors/error-code.js';

/** AUTH 模块 1_002_000_xxx */
export const AuthErrorCodes = {
  CAPTCHA_INVALID: new ErrorCode(1_002_000_000, '验证码错误'),
  ACCOUNT_LOCKED: new ErrorCode(
    1_002_000_001,
    '密码输入错误次数过多，账户已锁定',
  ),
  USER_DISABLED: new ErrorCode(1_002_000_002, '用户已停用，请联系管理员'),
  BAD_CREDENTIALS: new ErrorCode(1_002_000_003, '用户不存在/密码错误'),
  REGISTER_DISABLED: new ErrorCode(
    1_002_000_004,
    '当前系统没有开启注册功能！',
  ),
  PASSWORD_MISMATCH: new ErrorCode(1_002_000_005, '两次输入的密码不一致'),
  SESSION_EXPIRED: new ErrorCode(1_002_000_006, '服务器超时，请重新登录'),
  PASSWORD_WRONG: new ErrorCode(1_002_000_007, '密码错误，请重新输入'),
} as const;
