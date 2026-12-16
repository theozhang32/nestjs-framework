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
} from '@nestjs/common';
import { idListSchema, idSchema } from '../../../common/schemas/ids.js';
import { UserService } from './user.service.js';
import {
  assignRoleSchema,
  createUserSchema,
  deptTreeQuerySchema,
  resetPasswordSchema,
  updateUserSchema,
  userListQuerySchema,
  userStatusSchema,
  type AssignRole,
  type CreateUser,
  type DeptTreeQuery,
  type ResetPassword,
  type UpdateUser,
  type UserListQuery,
  type UserStatus,
} from './user.schemas.js';

@Controller('system/user')
export class UserController {
  constructor(private readonly users: UserService) {}

  @Get('list')
  list(@Query({ schema: userListQuerySchema }) query: UserListQuery) {
    return this.users.list(query);
  }

  @Get('deptTree')
  deptTree(@Query({ schema: deptTreeQuerySchema }) query: DeptTreeQuery) {
    return this.users.deptTree(query);
  }

  @Get('authRole/:userId')
  authRole(@Param('userId', { schema: idSchema }) userId: number) {
    return this.users.authRoleForm(userId);
  }

  @Get(':userId')
  detail(@Param('userId', { schema: idSchema }) userId: number) {
    return this.users.form(userId);
  }

  @Get()
  form() {
    return this.users.form();
  }

  @Post()
  @HttpCode(HttpStatus.OK)
  create(@Body({ schema: createUserSchema }) body: CreateUser) {
    return this.users.create(body);
  }

  @Put('resetPwd')
  resetPwd(@Body({ schema: resetPasswordSchema }) body: ResetPassword) {
    return this.users.resetPassword(body);
  }

  @Put('changeStatus')
  changeStatus(@Body({ schema: userStatusSchema }) body: UserStatus) {
    return this.users.changeStatus(body);
  }

  @Put('authRole')
  assignRoles(@Body({ schema: assignRoleSchema }) body: AssignRole) {
    return this.users.assignRoles(body);
  }

  @Put()
  update(@Body({ schema: updateUserSchema }) body: UpdateUser) {
    return this.users.update(body);
  }

  @Delete(':userIds')
  remove(@Param('userIds', { schema: idListSchema }) userIds: number[]) {
    return this.users.remove(userIds);
  }
}
