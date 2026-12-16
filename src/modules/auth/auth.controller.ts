import { CurrentUser, Public } from '@nestjs/authentication';
import { Can } from '@nestjs/authorization';
import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Post,
  Req,
} from '@nestjs/common';
import type { NodeRequest } from '@nestjs/platform-node';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';
import {
  ajaxOkSchema,
  ajaxResultSchema,
} from '../../common/schemas/swagger-response.js';
import { AuthService } from './auth.service.js';
import {
  captchaImageSchema,
  loginResultSchema,
  loginSchema,
  registerSchema,
  routerVoSchema,
  unlockScreenSchema,
  userInfoResultSchema,
  type LoginBody,
  type RegisterBody,
  type UnlockScreenBody,
} from './auth.schemas.js';
import type { AuthUser } from './auth.types.js';

@ApiTags('认证')
@Controller()
export class AuthController {
  constructor(private readonly auth: AuthService) {}

  @Public()
  @Get('captchaImage')
  @ApiOperation({ summary: '获取验证码' })
  @ApiOkResponse({
    description: '获取验证码',
    standardSchema: captchaImageSchema,
  })
  captchaImage() {
    return this.auth.captchaImage();
  }

  @Public()
  @Post('login')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: '登录' })
  @ApiOkResponse({ description: '登录', standardSchema: loginResultSchema })
  login(
    @Body({ schema: loginSchema }) body: LoginBody,
    @Req() req: NodeRequest,
  ) {
    return this.auth.login(body, {
      ip: clientIp(req),
      userAgent: req.headers['user-agent'],
    });
  }

  @Public()
  @Post('register')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: '注册' })
  @ApiOkResponse({ description: '注册', standardSchema: ajaxOkSchema })
  register(@Body({ schema: registerSchema }) body: RegisterBody) {
    return this.auth.register(body);
  }

  @Public()
  @Post('logout')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: '退出登录' })
  @ApiOkResponse({ description: '退出登录', standardSchema: ajaxOkSchema })
  async logout(@Req() req: NodeRequest) {
    const authorization = req.headers.authorization;
    await this.auth.logout(
      typeof authorization === 'string' ? authorization : undefined,
    );
  }

  @Can.Anyone()
  @Post('unlockscreen')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: '解锁屏幕' })
  @ApiOkResponse({ description: '解锁屏幕', standardSchema: ajaxOkSchema })
  unlockScreen(
    @Body({ schema: unlockScreenSchema }) body: UnlockScreenBody,
    @CurrentUser() user: AuthUser,
  ) {
    return this.auth.unlockScreen(user, body);
  }

  @Can.Anyone()
  @Get('getInfo')
  @ApiOperation({ summary: '获取用户信息' })
  @ApiOkResponse({
    description: '获取用户信息',
    standardSchema: userInfoResultSchema,
  })
  getInfo(@CurrentUser() user: AuthUser) {
    return this.auth.getInfo(user);
  }

  @Can.Anyone()
  @Get('getRouters')
  @ApiOperation({ summary: '获取路由' })
  @ApiOkResponse({
    description: '获取路由',
    standardSchema: ajaxResultSchema(routerVoSchema.array()),
  })
  getRouters(@CurrentUser() user: AuthUser) {
    return this.auth.getRouters(user);
  }
}

function clientIp(req: NodeRequest): string {
  const forwarded = req.headers['x-forwarded-for'];
  if (typeof forwarded === 'string' && forwarded.length > 0) {
    return forwarded.split(',')[0]?.trim() || '127.0.0.1';
  }
  return req.socket?.remoteAddress ?? '127.0.0.1';
}
