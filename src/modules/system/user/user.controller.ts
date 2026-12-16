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
import {
  ApiBody,
  ApiConsumes,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
} from '@nestjs/swagger';
import { BizException } from '../../../common/errors/biz.exception.js';
import { SystemErrorCodes } from '../error-codes.js';
import { idListSchema, idSchema } from '../../../common/schemas/ids.js';
import {
  ajaxOkSchema,
  ajaxResultSchema,
  tableResultSchema,
} from '../../../common/schemas/swagger-response.js';
import { toScopeActor, type AuthUser } from '../../auth/auth.types.js';
import { RequirePerm } from '../../auth/require-perm.js';
import { OperLog } from '../../monitor/operlog/oper-log.decorator.js';
import { BusinessType } from '../../monitor/operlog/oper-log.types.js';
import { UserService } from './user.service.js';
import {
  assignRoleSchema,
  createUserSchema,
  deptTreeNodeSchema,
  deptTreeQuerySchema,
  importUserBodyOpenApi,
  importUserBodySchema,
  resetPasswordSchema,
  updateUserSchema,
  userAuthRoleResultSchema,
  userDetailResultSchema,
  userFormResultSchema,
  userListQuerySchema,
  userStatusSchema,
  userViewSchema,
  type AssignRole,
  type CreateUser,
  type DeptTreeQuery,
  type ImportUserBody,
  type ResetPassword,
  type UpdateUser,
  type UserListQuery,
  type UserStatus,
} from './user.schemas.js';

@ApiTags('用户管理')
@Controller('system/user')
export class UserController {
  constructor(private readonly users: UserService) {}

  @ApiOperation({ summary: '分页查询用户列表' })
  @ApiOkResponse({
    description: '分页查询用户列表',
    standardSchema: tableResultSchema(userViewSchema),
  })
  @RequirePerm('system:user:list')
  @Get('list')
  list(
    @Query({ schema: userListQuerySchema }) query: UserListQuery,
    @CurrentUser() user: AuthUser,
  ) {
    return this.users.list(query, toScopeActor(user));
  }

  @ApiOperation({ summary: '导出用户数据' })
  @ApiOkResponse({ description: '导出用户 Excel 文件' })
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

  @ApiOperation({ summary: '导入用户数据' })
  @ApiConsumes('multipart/form-data')
  @ApiBody({ description: '用户导入', schema: importUserBodyOpenApi })
  @ApiOkResponse({ description: '导入用户数据', standardSchema: ajaxOkSchema })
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
      throw new BizException(SystemErrorCodes.USER_IMPORT_EMPTY);
    }
    const message = await this.users.importUsers(
      { buffer: file.buffer },
      body.updateSupport ?? false,
      toScopeActor(user),
    );
    return { code: 0, msg: message };
  }

  @ApiOperation({ summary: '下载用户导入模板' })
  @ApiOkResponse({ description: '下载用户导入模板 Excel 文件' })
  @Post('importTemplate')
  @HttpCode(HttpStatus.OK)
  importTemplate() {
    return this.users.importTemplate();
  }

  @ApiOperation({ summary: '查询部门树' })
  @ApiOkResponse({
    description: '查询部门树',
    standardSchema: ajaxResultSchema(deptTreeNodeSchema.array()),
  })
  @RequirePerm('system:user:list')
  @Get('deptTree')
  deptTree(
    @Query({ schema: deptTreeQuerySchema }) query: DeptTreeQuery,
    @CurrentUser() user: AuthUser,
  ) {
    return this.users.deptTree(query, toScopeActor(user));
  }

  @ApiOperation({ summary: '查询用户授权角色' })
  @ApiOkResponse({
    description: '查询用户授权角色',
    standardSchema: userAuthRoleResultSchema,
  })
  @RequirePerm('system:user:query')
  @Get('authRole/:userId')
  authRole(
    @Param('userId', { schema: idSchema }) userId: number,
    @CurrentUser() user: AuthUser,
  ) {
    return this.users.authRoleForm(userId, toScopeActor(user));
  }

  @ApiOperation({ summary: '查询用户详情' })
  @ApiOkResponse({
    description: '查询用户详情',
    standardSchema: userDetailResultSchema,
  })
  @RequirePerm('system:user:query')
  @Get(':userId')
  detail(
    @Param('userId', { schema: idSchema }) userId: number,
    @CurrentUser() user: AuthUser,
  ) {
    return this.users.form(userId, toScopeActor(user));
  }

  @ApiOperation({ summary: '获取新增用户表单' })
  @ApiOkResponse({
    description: '获取新增用户表单',
    standardSchema: userFormResultSchema,
  })
  @RequirePerm('system:user:query')
  @Get()
  form(@CurrentUser() user: AuthUser) {
    return this.users.form(undefined, toScopeActor(user));
  }

  @ApiOperation({ summary: '新增用户' })
  @ApiOkResponse({ description: '新增用户', standardSchema: ajaxOkSchema })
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

  @ApiOperation({ summary: '重置用户密码' })
  @ApiOkResponse({ description: '重置用户密码', standardSchema: ajaxOkSchema })
  @OperLog({ title: '用户管理', businessType: BusinessType.UPDATE })
  @RequirePerm('system:user:resetPwd')
  @Put('resetPwd')
  resetPwd(
    @Body({ schema: resetPasswordSchema }) body: ResetPassword,
    @CurrentUser() user: AuthUser,
  ) {
    return this.users.resetPassword(body, toScopeActor(user));
  }

  @ApiOperation({ summary: '修改用户状态' })
  @ApiOkResponse({ description: '修改用户状态', standardSchema: ajaxOkSchema })
  @OperLog({ title: '用户管理', businessType: BusinessType.UPDATE })
  @RequirePerm('system:user:edit')
  @Put('changeStatus')
  changeStatus(
    @Body({ schema: userStatusSchema }) body: UserStatus,
    @CurrentUser() user: AuthUser,
  ) {
    return this.users.changeStatus(body, toScopeActor(user));
  }

  @ApiOperation({ summary: '分配用户角色' })
  @ApiOkResponse({ description: '分配用户角色', standardSchema: ajaxOkSchema })
  @OperLog({ title: '用户管理', businessType: BusinessType.GRANT })
  @RequirePerm('system:user:edit')
  @Put('authRole')
  assignRoles(
    @Body({ schema: assignRoleSchema }) body: AssignRole,
    @CurrentUser() user: AuthUser,
  ) {
    return this.users.assignRoles(body, toScopeActor(user));
  }

  @ApiOperation({ summary: '修改用户' })
  @ApiOkResponse({ description: '修改用户', standardSchema: ajaxOkSchema })
  @OperLog({ title: '用户管理', businessType: BusinessType.UPDATE })
  @RequirePerm('system:user:edit')
  @Put()
  update(
    @Body({ schema: updateUserSchema }) body: UpdateUser,
    @CurrentUser() user: AuthUser,
  ) {
    return this.users.update(body, toScopeActor(user));
  }

  @ApiOperation({ summary: '删除用户' })
  @ApiOkResponse({ description: '删除用户', standardSchema: ajaxOkSchema })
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
