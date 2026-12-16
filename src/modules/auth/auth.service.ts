import { JwtVerifier, TokenService } from '@nestjs/authentication';
import { Injectable } from '@nestjs/common';
import { AppConfigService } from '../../core/config/app-config.service.js';
import { BizException } from '../../common/errors/biz.exception.js';
import { AJAX_SUCCESS_CODE, ok } from '../../common/response/ajax-result.js';
import { AuthErrorCodes } from './error-codes.js';
import { ConfigService } from '../system/config/config.service.js';
import { LogininforService } from '../monitor/logininfor/logininfor.service.js';
import { PermissionService } from '../system/permission/permission.service.js';
import { RoleService } from '../system/role/role.service.js';
import { RouteService } from '../system/route/route.service.js';
import { SystemCache } from '../system/shared/system-cache.js';
import { UserService } from '../system/user/user.service.js';
import type { AuthUser } from './auth.types.js';
import { isRootUser } from './auth.types.js';
import { CaptchaService } from './captcha.service.js';
import { CredentialsService } from './credentials.service.js';
import { LOGIN_USER_KEY_CLAIM } from './login-session.js';
import { LoginSessionService } from './login-session.service.js';
import { toRouterVos } from './routers.mapper.js';
import type { LoginBody, RegisterBody, UnlockScreenBody } from './auth.schemas.js';

const LOGIN_FAIL = '1';
const LOGIN_SUCCESS = '0';

@Injectable()
export class AuthService {
  private readonly jwtVerifier: JwtVerifier;

  constructor(
    private readonly credentials: CredentialsService,
    private readonly tokens: TokenService,
    private readonly sessions: LoginSessionService,
    private readonly captcha: CaptchaService,
    private readonly cache: SystemCache,
    private readonly appConfig: AppConfigService,
    private readonly configs: ConfigService,
    private readonly users: UserService,
    private readonly roles: RoleService,
    private readonly permissions: PermissionService,
    private readonly routes: RouteService,
    private readonly loginLogs: LogininforService,
  ) {
    this.jwtVerifier = new JwtVerifier({ key: this.appConfig.jwtSecret });
  }

  /** 生成验证码图片 */
  async captchaImage() {
    const image = await this.captcha.create();
    return {
      code: AJAX_SUCCESS_CODE,
      msg: '操作成功',
      ...image,
    };
  }

  /** 校验验证码与口令并签发访问令牌 */
  async login(body: LoginBody, client: { ip: string; userAgent?: string }) {
    if (!(await this.captcha.verify(body.uuid, body.code))) {
      await this.writeLoginLog(body.username, LOGIN_FAIL, '验证码错误', client);
      throw new BizException(AuthErrorCodes.CAPTCHA_INVALID);
    }

    const errCnt = await this.cache.getPwdErrCnt(body.username);
    if (errCnt >= this.appConfig.loginMaxRetry) {
      await this.writeLoginLog(
        body.username,
        LOGIN_FAIL,
        '密码输入错误次数过多，账户已锁定',
        client,
      );
      throw new BizException(AuthErrorCodes.ACCOUNT_LOCKED);
    }

    const verified = await this.credentials.verify(body.username, body.password);
    if (!verified.ok) {
      if (verified.reason === 'disabled') {
        await this.writeLoginLog(body.username, LOGIN_FAIL, '用户已停用', client);
        throw new BizException(AuthErrorCodes.USER_DISABLED);
      }
      const next = await this.bumpPwdErr(body.username);
      await this.writeLoginLog(
        body.username,
        LOGIN_FAIL,
        '用户不存在/密码错误',
        client,
      );
      if (next >= this.appConfig.loginMaxRetry) {
        throw new BizException(AuthErrorCodes.ACCOUNT_LOCKED);
      }
      throw new BizException(AuthErrorCodes.BAD_CREDENTIALS);
    }

    const session = await this.sessions.create({
      userId: verified.user.userId,
      userName: verified.user.userName,
      deptName: verified.user.deptName,
      ipaddr: client.ip,
      userAgent: client.userAgent,
    });
    const { accessToken } = await this.tokens.issue(
      String(verified.user.userId),
      {
        method: 'password',
        claims: { [LOGIN_USER_KEY_CLAIM]: session.tokenId },
      },
    );
    await this.cache.clearPwdErrCnt(body.username);
    await this.users.recordLogin(verified.user.userId, client.ip);
    await this.writeLoginLog(body.username, LOGIN_SUCCESS, '登录成功', client);

    return {
      code: AJAX_SUCCESS_CODE,
      msg: '操作成功',
      token: accessToken,
    };
  }

  /**
   * 登出：有合法 Bearer 则清会话；无 token / 坏 token 也成功。
   */
  async logout(authorization?: string): Promise<void> {
    const tokenId = await this.resolveTokenId(authorization);
    if (tokenId) {
      await this.sessions.remove(tokenId);
    }
  }

  private async resolveTokenId(
    authorization?: string,
  ): Promise<string | undefined> {
    if (!authorization) {
      return undefined;
    }
    const match = /^Bearer\s+(.+)$/i.exec(authorization.trim());
    const jwt = match?.[1]?.trim();
    if (!jwt) {
      return undefined;
    }
    try {
      const claims = await this.jwtVerifier.verify(jwt);
      const tokenId = claims[LOGIN_USER_KEY_CLAIM];
      return typeof tokenId === 'string' && tokenId.length > 0
        ? tokenId
        : undefined;
    } catch {
      return undefined;
    }
  }

  /** 注册新用户 */
  async register(body: RegisterBody): Promise<void> {
    const enabled = await this.configs.valueByKey('sys.account.registerUser');
    if (enabled !== 'true') {
      throw new BizException(AuthErrorCodes.REGISTER_DISABLED);
    }
    if (body.password !== body.confirmPassword) {
      throw new BizException(AuthErrorCodes.PASSWORD_MISMATCH);
    }
    if (!(await this.captcha.verify(body.uuid, body.code))) {
      throw new BizException(AuthErrorCodes.CAPTCHA_INVALID);
    }
    await this.users.register(body.username, body.password);
  }

  /** 校验当前用户密码以解锁屏幕 */
  async unlockScreen(user: AuthUser, body: UnlockScreenBody): Promise<void> {
    const credential = await this.users.findCredential(user.userName);
    if (!credential) {
      throw new BizException(AuthErrorCodes.SESSION_EXPIRED);
    }
    const ok = await this.credentials.matches(body.password, credential.password);
    if (!ok) {
      throw new BizException(AuthErrorCodes.PASSWORD_WRONG);
    }
  }

  /** 获取当前用户、角色与权限 */
  async getInfo(user: AuthUser) {
    const full = await this.users.findByUserName(user.userName);
    const roleKeys = await this.roles.roleKeysForUser(user.userId);
    let permissionCodes = await this.permissions.codesForUser(user.userId);
    if (isRootUser(user)) {
      permissionCodes = ['*:*:*'];
    }

    const pwdChrtype =
      (await this.configs.valueByKey('sys.account.chrtype')) || '0';
    const validateDays = Number(
      (await this.configs.valueByKey('sys.account.passwordValidateDays')) || '0',
    );

    return {
      code: AJAX_SUCCESS_CODE,
      msg: '操作成功',
      user: full,
      roles: roleKeys,
      permissions: permissionCodes,
      pwdChrtype,
      isDefaultModifyPwd: await this.isDefaultPassword(user),
      isPasswordExpired: this.isPasswordExpired(user, validateDays),
    };
  }

  /** 获取当前用户可访问的前端路由 */
  async getRouters(user: AuthUser) {
    const tree = await this.routes.accessibleTree(user.userId);
    return ok(toRouterVos(tree));
  }

  private async isDefaultPassword(user: AuthUser): Promise<boolean> {
    const init = await this.configs.valueByKey('sys.user.initPassword');
    if (!init) {
      return false;
    }
    const credential = await this.users.findCredential(user.userName);
    if (!credential) {
      return false;
    }
    return this.credentials.matches(init, credential.password);
  }

  private isPasswordExpired(user: AuthUser, days: number): boolean {
    if (!Number.isFinite(days) || days <= 0 || !user.pwdUpdateDate) {
      return false;
    }
    const ms = days * 24 * 60 * 60 * 1000;
    return Date.now() - user.pwdUpdateDate.getTime() > ms;
  }

  private async bumpPwdErr(userName: string): Promise<number> {
    const next = (await this.cache.getPwdErrCnt(userName)) + 1;
    await this.cache.setPwdErrCnt(userName, next);
    return next;
  }

  private async writeLoginLog(
    userName: string,
    status: '0' | '1',
    msg: string,
    client: { ip: string; userAgent?: string },
  ): Promise<void> {
    try {
      await this.loginLogs.record({
        userName,
        status,
        msg,
        ipaddr: client.ip,
        browser: client.userAgent?.slice(0, 50) ?? '',
        os: '',
      });
    } catch {
      // 登录日志失败不阻断主流程
    }
  }
}
