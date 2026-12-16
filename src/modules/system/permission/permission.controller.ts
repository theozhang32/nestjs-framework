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
import { PermissionService } from './permission.service.js';
import {
  createPermissionSchema,
  permissionListQuerySchema,
  updatePermissionSchema,
  type CreatePermission,
  type PermissionListQuery,
  type UpdatePermission,
} from './permission.schemas.js';

@Controller('system/permission')
export class PermissionController {
  constructor(private readonly permissions: PermissionService) {}

  @Get('list')
  list(@Query({ schema: permissionListQuerySchema }) query: PermissionListQuery) {
    return this.permissions.list(query);
  }

  @Get('optionselect')
  options() {
    return this.permissions.options();
  }

  @Get('user/:userId')
  codesForUser(@Param('userId', { schema: idSchema }) userId: number) {
    return this.permissions.codesForUser(userId);
  }

  @Get(':permissionId')
  findOne(
    @Param('permissionId', { schema: idSchema }) permissionId: number,
  ) {
    return this.permissions.findOne(permissionId);
  }

  @Post()
  @HttpCode(HttpStatus.OK)
  create(@Body({ schema: createPermissionSchema }) body: CreatePermission) {
    return this.permissions.create(body);
  }

  @Put()
  update(@Body({ schema: updatePermissionSchema }) body: UpdatePermission) {
    return this.permissions.update(body);
  }

  @Delete(':permissionIds')
  remove(
    @Param('permissionIds', { schema: idListSchema }) permissionIds: number[],
  ) {
    return this.permissions.remove(permissionIds);
  }
}
