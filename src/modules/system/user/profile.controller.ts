import { CurrentUser } from '@nestjs/authentication';
import { Can } from '@nestjs/authorization';
import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Post,
  Put,
  Req,
} from '@nestjs/common';
import type { NodeRequest } from '@nestjs/platform-node';
import { mkdir, writeFile } from 'node:fs/promises';
import { extname, join } from 'node:path';
import { randomUUID } from 'node:crypto';
import { BizException } from '../../../common/errors/biz.exception.js';
import { AJAX_SUCCESS_CODE } from '../../../common/response/ajax-result.js';
import { AppConfigService } from '../../../core/config/app-config.service.js';
import type { AuthUser } from '../../auth/auth.types.js';
import { OperLog } from '../operlog/oper-log.decorator.js';
import { BusinessType } from '../operlog/oper-log.types.js';
import { UserService } from './user.service.js';
import {
  updateProfileSchema,
  updatePwdSchema,
  type UpdateProfile,
  type UpdatePwd,
} from './user.schemas.js';

@Controller('system/user/profile')
@Can.Anyone()
export class ProfileController {
  constructor(
    private readonly users: UserService,
    private readonly appConfig: AppConfigService,
  ) {}

  @Get()
  profile(@CurrentUser() user: AuthUser) {
    return this.users.profile(user.userId);
  }

  @OperLog({ title: '个人信息', businessType: BusinessType.UPDATE })
  @Put()
  update(
    @Body({ schema: updateProfileSchema }) body: UpdateProfile,
    @CurrentUser() user: AuthUser,
  ) {
    return this.users.updateProfile(user.userId, body);
  }

  @OperLog({ title: '个人信息', businessType: BusinessType.UPDATE })
  @Put('updatePwd')
  updatePwd(
    @Body({ schema: updatePwdSchema }) body: UpdatePwd,
    @CurrentUser() user: AuthUser,
  ) {
    return this.users.updatePwd(user.userId, body);
  }

  /**
   * 头像上传。platform-node 无 Multer 时，从 raw multipart 解析 `avatarfile` 字段。
   */
  @OperLog({ title: '用户头像', businessType: BusinessType.UPDATE })
  @Post('avatar')
  @HttpCode(HttpStatus.OK)
  async avatar(@Req() req: NodeRequest, @CurrentUser() user: AuthUser) {
    const file = await readMultipartFile(req, 'avatarfile');
    if (!file) {
      throw new BizException('上传图片异常，请联系管理员');
    }
    const ext = safeImageExt(file.filename, file.contentType);
    if (!ext) {
      throw new BizException('上传图片异常，请联系管理员');
    }
    const relative = `/avatar/${randomUUID()}${ext}`;
    const absDir = join(this.appConfig.uploadDir, 'avatar');
    await mkdir(absDir, { recursive: true });
    await writeFile(join(this.appConfig.uploadDir, relative.replace(/^\//, '')), file.data);
    await this.users.updateAvatar(user.userId, relative);
    return {
      code: AJAX_SUCCESS_CODE,
      msg: '操作成功',
      imgUrl: relative,
    };
  }
}

type UploadedPart = {
  filename: string;
  contentType: string;
  data: Buffer;
};

async function readMultipartFile(
  req: NodeRequest,
  fieldName: string,
): Promise<UploadedPart | null> {
  const contentType = String(req.headers['content-type'] ?? '');
  const boundaryMatch = /boundary=(?:"([^"]+)"|([^;]+))/i.exec(contentType);
  const boundary = boundaryMatch?.[1] ?? boundaryMatch?.[2];
  if (!boundary) {
    return null;
  }
  const chunks: Buffer[] = [];
  for await (const chunk of req) {
    chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk));
  }
  const raw = Buffer.concat(chunks);
  const parts = raw.toString('binary').split(`--${boundary}`);
  for (const part of parts) {
    if (!part.includes(`name="${fieldName}"`)) {
      continue;
    }
    const headerEnd = part.indexOf('\r\n\r\n');
    if (headerEnd < 0) {
      continue;
    }
    const headers = part.slice(0, headerEnd);
    const body = part.slice(headerEnd + 4).replace(/\r\n$/, '');
    const filename =
      /filename="([^"]*)"/i.exec(headers)?.[1] ??
      /filename\*=UTF-8''([^;\r\n]+)/i.exec(headers)?.[1] ??
      '';
    const type = /Content-Type:\s*([^\r\n]+)/i.exec(headers)?.[1]?.trim() ?? '';
    if (!filename) {
      continue;
    }
    return {
      filename: decodeURIComponent(filename),
      contentType: type,
      data: Buffer.from(body, 'binary'),
    };
  }
  return null;
}

function safeImageExt(filename: string, contentType: string): string | null {
  const fromName = extname(filename).toLowerCase();
  const allowed = new Set(['.png', '.jpg', '.jpeg', '.gif', '.webp']);
  if (allowed.has(fromName)) {
    return fromName === '.jpeg' ? '.jpg' : fromName;
  }
  if (contentType.includes('png')) {
    return '.png';
  }
  if (contentType.includes('jpeg') || contentType.includes('jpg')) {
    return '.jpg';
  }
  if (contentType.includes('gif')) {
    return '.gif';
  }
  if (contentType.includes('webp')) {
    return '.webp';
  }
  return null;
}
