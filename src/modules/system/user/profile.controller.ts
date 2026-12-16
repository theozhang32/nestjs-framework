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
  UploadedFile,
  UseInterceptors,
} from '@nestjs/common';
import type { StoredUpload } from '@nestjs/storage';
import { BizException } from '../../../common/errors/biz.exception.js';
import { AJAX_SUCCESS_CODE } from '../../../common/response/ajax-result.js';
import { AvatarUploadInterceptor } from '../../file/file.interceptors.js';
import { toResourcePath } from '../../file/file.path.js';
import { FileService } from '../../file/file.service.js';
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
    private readonly fileService: FileService,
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

  @OperLog({ title: '用户头像', businessType: BusinessType.UPDATE })
  @Post('avatar')
  @HttpCode(HttpStatus.OK)
  @UseInterceptors(AvatarUploadInterceptor())
  async avatar(
    @UploadedFile() file: StoredUpload | undefined,
    @CurrentUser() user: AuthUser,
  ) {
    if (!file?.key) {
      throw new BizException('上传图片异常，请联系管理员');
    }
    await this.fileService.assertOriginalName(file);
    const imgUrl = toResourcePath(file.key);
    await this.users.updateAvatar(user.userId, imgUrl);
    return {
      code: AJAX_SUCCESS_CODE,
      msg: '操作成功',
      imgUrl,
    };
  }
}
