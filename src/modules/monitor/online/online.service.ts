import { Injectable } from '@nestjs/common';
import type { LoginSession } from '../../auth/login-session.js';
import { LoginSessionService } from '../../auth/login-session.service.js';
import type { OnlineListQuery } from './online.schemas.js';

export type SysUserOnline = {
  tokenId: string;
  deptName: string;
  userName: string;
  ipaddr: string;
  loginLocation: string;
  browser: string;
  os: string;
  loginTime: number;
};

@Injectable()
export class OnlineService {
  constructor(private readonly sessions: LoginSessionService) {}

  /** 按条件查询在线用户 */
  async list(query: OnlineListQuery) {
    const rows = (await this.sessions.list({
      ipaddr: query.ipaddr || undefined,
      userName: query.userName || undefined,
    })).map(toOnlineView);
    return { rows, total: rows.length };
  }

  /** 强制下线指定会话 */
  async forceLogout(tokenId: string): Promise<void> {
    await this.sessions.remove(tokenId);
  }
}

function toOnlineView(session: LoginSession): SysUserOnline {
  return {
    tokenId: session.tokenId,
    deptName: session.deptName,
    userName: session.userName,
    ipaddr: session.ipaddr,
    loginLocation: session.loginLocation,
    browser: session.browser,
    os: session.os,
    loginTime: session.loginTime,
  };
}
