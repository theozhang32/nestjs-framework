import { Can } from '@nestjs/authorization';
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
import { idSchema } from '../../../common/schemas/ids.js';
import { RequirePerm } from '../../auth/require-perm.js';
import { OperLog } from '../operlog/oper-log.decorator.js';
import { BusinessType } from '../operlog/oper-log.types.js';
import { RouteService } from './route.service.js';
import {
  createRouteSchema,
  routeListQuerySchema,
  updateRouteSchema,
  updateRouteSortSchema,
  type CreateRoute,
  type RouteListQuery,
  type UpdateRoute,
  type UpdateRouteSort,
} from './route.schemas.js';

@Controller('system/route')
export class RouteController {
  constructor(private readonly routes: RouteService) {}

  @RequirePerm('system:route:list')
  @Get('list')
  list(@Query({ schema: routeListQuerySchema }) query: RouteListQuery) {
    return this.routes.list(query);
  }

  @Can.Anyone()
  @Get('treeselect')
  tree() {
    return this.routes.tree();
  }

  @Can.Anyone()
  @Get('user/:userId')
  accessibleTree(@Param('userId', { schema: idSchema }) userId: number) {
    return this.routes.accessibleTree(userId);
  }

  @RequirePerm('system:route:query')
  @Get(':routeId')
  findOne(@Param('routeId', { schema: idSchema }) routeId: number) {
    return this.routes.findOne(routeId);
  }

  @OperLog({ title: '路由管理', businessType: BusinessType.INSERT })
  @RequirePerm('system:route:add')
  @Post()
  @HttpCode(HttpStatus.OK)
  create(@Body({ schema: createRouteSchema }) body: CreateRoute) {
    return this.routes.create(body);
  }

  @OperLog({ title: '保存路由排序', businessType: BusinessType.UPDATE })
  @RequirePerm('system:route:edit')
  @Put('updateSort')
  updateSort(@Body({ schema: updateRouteSortSchema }) body: UpdateRouteSort) {
    return this.routes.updateSort(body);
  }

  @OperLog({ title: '路由管理', businessType: BusinessType.UPDATE })
  @RequirePerm('system:route:edit')
  @Put()
  update(@Body({ schema: updateRouteSchema }) body: UpdateRoute) {
    return this.routes.update(body);
  }

  @OperLog({ title: '路由管理', businessType: BusinessType.DELETE })
  @RequirePerm('system:route:remove')
  @Delete(':routeId')
  remove(@Param('routeId', { schema: idSchema }) routeId: number) {
    return this.routes.remove(routeId);
  }
}
