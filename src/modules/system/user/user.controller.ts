import { CurrentUser } from '@nestjs/authentication';
import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Post,
  Put,
  Query,
  UploadedFile,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-node';
import { BizException } from '../../../common/errors/biz.exception.js';
import { idListSchema, idSchema } from '../../../common/schemas/ids.js';
import { toScopeActor, type AuthUser } from '../../auth/auth.types.js';
import { RequirePerm } from '../../auth/require-perm.js';
import { OperLog } from '../operlog/oper-log.decorator.js';
import { BusinessType } from '../operlog/oper-log.types.js';
import { UserService } from './user.service.js';
import {
  assignRoleSchema,
  createUserSchema,
  deptTreeQuerySchema,
  importUserBodySchema,
  resetPasswordSchema,
  updateUserSchema,
  userListQuerySchema,
  userStatusSchema,
  type AssignRole,
  type CreateUser,
  type DeptTreeQuery,
  type ImportUserBody,
  type ResetPassword,
  type UpdateUser,
  type UserListQuery,
  type UserStatus,
} from './user.schemas.js';

@Controller('system/user')
export class UserController {
  constructor(private readonly users: UserService) {}

  @RequirePerm('system:user:list')
  @Get('list')
  list(
    @Query({ schema: userListQuerySchema }) query: UserListQuery,
    @CurrentUser() user: AuthUser,
  ) {
    return this.users.list(query, toScopeActor(user));
  }

  @OperLog({ title: '用户管理', businessType: BusinessType.EXPORT })
  @RequirePerm('system:user:export')
  @Post('export')
  @HttpCode(HttpStatus.OK)
  export(
    @Query({ schema: userListQuerySchema }) query: UserListQuery,
    @CurrentUser() user: AuthUser,
  ) {
    return this.users.export(query, toScopeActor(user));
  }

  @OperLog({ title: '用户管理', businessType: BusinessType.IMPORT })
  @RequirePerm('system:user:import')
  @Post('importData')
  @HttpCode(HttpStatus.OK)
  @UseInterceptors(FileInterceptor('file'))
  async importData(
    @UploadedFile()
    file: { buffer?: Buffer; originalname?: string } | undefined,
    @Body({ schema: importUserBodySchema }) body: ImportUserBody,
    @CurrentUser() user: AuthUser,
  ) {
    if (!file?.buffer?.length) {
      throw new BizException('导入用户数据不能为空！');
    }
    const message = await this.users.importUsers(
      { buffer: file.buffer },
      body.updateSupport ?? false,
      toScopeActor(user),
    );
    return { code: 0, msg: message };
  }

  @Post('importTemplate')
  @HttpCode(HttpStatus.OK)
  importTemplate() {
    return this.users.importTemplate();
  }

  @RequirePerm('system:user:list')
  @Get('deptTree')
  deptTree(
    @Query({ schema: deptTreeQuerySchema }) query: DeptTreeQuery,
    @CurrentUser() user: AuthUser,
  ) {
    return this.users.deptTree(query, toScopeActor(user));
  }

  @RequirePerm('system:user:query')
  @Get('authRole/:userId')
  authRole(
    @Param('userId', { schema: idSchema }) userId: number,
    @CurrentUser() user: AuthUser,
  ) {
    return this.users.authRoleForm(userId, toScopeActor(user));
  }

  @RequirePerm('system:user:query')
  @Get(':userId')
  detail(
    @Param('userId', { schema: idSchema }) userId: number,
    @CurrentUser() user: AuthUser,
  ) {
    return this.users.form(userId, toScopeActor(user));
  }

  @RequirePerm('system:user:query')
  @Get()
  form(@CurrentUser() user: AuthUser) {
    return this.users.form(undefined, toScopeActor(user));
  }

  @OperLog({ title: '用户管理', businessType: BusinessType.INSERT })
  @RequirePerm('system:user:add')
  @Post()
  @HttpCode(HttpStatus.OK)
  create(
    @Body({ schema: createUserSchema }) body: CreateUser,
    @CurrentUser() user: AuthUser,
  ) {
    return this.users.create(body, toScopeActor(user));
  }

  @OperLog({ title: '用户管理', businessType: BusinessType.UPDATE })
  @RequirePerm('system:user:resetPwd')
  @Put('resetPwd')
  resetPwd(
    @Body({ schema: resetPasswordSchema }) body: ResetPassword,
    @CurrentUser() user: AuthUser,
  ) {
    return this.users.resetPassword(body, toScopeActor(user));
  }

  @OperLog({ title: '用户管理', businessType: BusinessType.UPDATE })
  @RequirePerm('system:user:edit')
  @Put('changeStatus')
  changeStatus(
    @Body({ schema: userStatusSchema }) body: UserStatus,
    @CurrentUser() user: AuthUser,
  ) {
    return this.users.changeStatus(body, toScopeActor(user));
  }

  @OperLog({ title: '用户管理', businessType: BusinessType.GRANT })
  @RequirePerm('system:user:edit')
  @Put('authRole')
  assignRoles(
    @Body({ schema: assignRoleSchema }) body: AssignRole,
    @CurrentUser() user: AuthUser,
  ) {
    return this.users.assignRoles(body, toScopeActor(user));
  }

  @OperLog({ title: '用户管理', businessType: BusinessType.UPDATE })
  @RequirePerm('system:user:edit')
  @Put()
  update(
    @Body({ schema: updateUserSchema }) body: UpdateUser,
    @CurrentUser() user: AuthUser,
  ) {
    return this.users.update(body, toScopeActor(user));
  }

  @OperLog({ title: '用户管理', businessType: BusinessType.DELETE })
  @RequirePerm('system:user:remove')
  @Delete(':userIds')
  remove(
    @Param('userIds', { schema: idListSchema }) userIds: number[],
    @CurrentUser() user: AuthUser,
  ) {
    return this.users.remove(userIds, toScopeActor(user));
  }
}
