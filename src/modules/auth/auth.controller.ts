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
import { AuthService } from './auth.service.js';
import {
  loginSchema,
  registerSchema,
  unlockScreenSchema,
  type LoginBody,
  type RegisterBody,
  type UnlockScreenBody,
} from './auth.schemas.js';
import type { AuthUser } from './auth.types.js';

@Controller()
export class AuthController {
  constructor(private readonly auth: AuthService) {}

  @Public()
  @Get('captchaImage')
  captchaImage() {
    return this.auth.captchaImage();
  }

  @Public()
  @Post('login')
  @HttpCode(HttpStatus.OK)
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
  register(@Body({ schema: registerSchema }) body: RegisterBody) {
    return this.auth.register(body);
  }

  @Public()
  @Post('logout')
  @HttpCode(HttpStatus.OK)
  async logout(@Req() req: NodeRequest) {
    const authorization = req.headers.authorization;
    await this.auth.logout(
      typeof authorization === 'string' ? authorization : undefined,
    );
  }

  @Can.Anyone()
  @Post('unlockscreen')
  @HttpCode(HttpStatus.OK)
  unlockScreen(
    @Body({ schema: unlockScreenSchema }) body: UnlockScreenBody,
    @CurrentUser() user: AuthUser,
  ) {
    return this.auth.unlockScreen(user, body);
  }

  @Can.Anyone()
  @Get('getInfo')
  getInfo(@CurrentUser() user: AuthUser) {
    return this.auth.getInfo(user);
  }

  @Can.Anyone()
  @Get('getRouters')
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
