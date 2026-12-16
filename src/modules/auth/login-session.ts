/** 缓存中的登录会话（在线用户列表直接投影此结构） */
export type LoginSession = {
  /** 会话 uuid，即 JWT claim `login_user_key` / 强退用的 tokenId */
  tokenId: string;
  userId: number;
  userName: string;
  deptName: string;
  ipaddr: string;
  loginLocation: string;
  browser: string;
  os: string;
  /** 登录时间（epoch ms） */
  loginTime: number;
  /** 过期时间（epoch ms） */
  expireTime: number;
};

/** 与若依 Constants.LOGIN_USER_KEY 一致，放进 JWT claims */
export const LOGIN_USER_KEY_CLAIM = 'login_user_key';

export type CreateLoginSessionInput = {
  userId: number;
  userName: string;
  deptName: string | null;
  ipaddr: string;
  userAgent?: string;
};
