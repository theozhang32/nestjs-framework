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
import {
  ApiBody,
  ApiConsumes,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
} from '@nestjs/swagger';
import { BizException } from '../../../common/errors/biz.exception.js';
import { FileErrorCodes } from '../../file/error-codes.js';
import { ajaxOkSchema } from '../../../common/schemas/swagger-response.js';
import { AJAX_SUCCESS_CODE } from '../../../common/response/ajax-result.js';
import { AvatarUploadInterceptor } from '../../file/file.interceptors.js';
import { toResourcePath } from '../../file/file.path.js';
import { FileService } from '../../file/file.service.js';
import type { AuthUser } from '../../auth/auth.types.js';
import { OperLog } from '../../monitor/operlog/oper-log.decorator.js';
import { BusinessType } from '../../monitor/operlog/oper-log.types.js';
import { UserService } from './user.service.js';
import {
  avatarResultSchema,
  avatarUploadBodyOpenApi,
  updateProfileSchema,
  updatePwdSchema,
  userProfileResultSchema,
  type UpdateProfile,
  type UpdatePwd,
} from './user.schemas.js';

@ApiTags('个人中心')
@Controller('system/user/profile')
@Can.Anyone()
export class ProfileController {
  constructor(
    private readonly users: UserService,
    private readonly fileService: FileService,
  ) {}

  @Get()
  @ApiOperation({ summary: '获取个人信息' })
  @ApiOkResponse({
    description: '获取个人信息',
    standardSchema: userProfileResultSchema,
  })
  profile(@CurrentUser() user: AuthUser) {
    return this.users.profile(user.userId);
  }

  @OperLog({ title: '个人信息', businessType: BusinessType.UPDATE })
  @Put()
  @ApiOperation({ summary: '修改个人信息' })
  @ApiOkResponse({ description: '修改个人信息', standardSchema: ajaxOkSchema })
  update(
    @Body({ schema: updateProfileSchema }) body: UpdateProfile,
    @CurrentUser() user: AuthUser,
  ) {
    return this.users.updateProfile(user.userId, body);
  }

  @OperLog({ title: '个人信息', businessType: BusinessType.UPDATE })
  @Put('updatePwd')
  @ApiOperation({ summary: '修改密码' })
  @ApiOkResponse({ description: '修改密码', standardSchema: ajaxOkSchema })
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
  @ApiOperation({ summary: '上传头像' })
  @ApiConsumes('multipart/form-data')
  @ApiBody({ description: '头像上传', schema: avatarUploadBodyOpenApi })
  @ApiOkResponse({
    description: '上传头像',
    standardSchema: avatarResultSchema,
  })
  async avatar(
    @UploadedFile() file: StoredUpload | undefined,
    @CurrentUser() user: AuthUser,
  ) {
    if (!file?.key) {
      throw new BizException(FileErrorCodes.AVATAR_UPLOAD_FAILED);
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
