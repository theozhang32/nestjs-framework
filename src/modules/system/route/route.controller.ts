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
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';
import { idSchema } from '../../../common/schemas/ids.js';
import {
  ajaxOkSchema,
  ajaxResultSchema,
} from '../../../common/schemas/swagger-response.js';
import { RequirePerm } from '../../auth/require-perm.js';
import { OperLog } from '../../monitor/operlog/oper-log.decorator.js';
import { BusinessType } from '../../monitor/operlog/oper-log.types.js';
import { RouteService } from './route.service.js';
import {
  createRouteSchema,
  routeAccessTreeSchema,
  routeListQuerySchema,
  routeTreeSelectSchema,
  routeViewSchema,
  updateRouteSchema,
  updateRouteSortSchema,
  type CreateRoute,
  type RouteListQuery,
  type UpdateRoute,
  type UpdateRouteSort,
} from './route.schemas.js';

@ApiTags('路由管理')
@Controller('system/route')
export class RouteController {
  constructor(private readonly routes: RouteService) {}

  @ApiOperation({ summary: '查询路由列表' })
  @ApiOkResponse({
    description: '返回路由列表',
    standardSchema: ajaxResultSchema(routeViewSchema.array()),
  })
  @RequirePerm('system:route:list')
  @Get('list')
  list(@Query({ schema: routeListQuerySchema }) query: RouteListQuery) {
    return this.routes.list(query);
  }

  @ApiOperation({ summary: '查询路由树' })
  @ApiOkResponse({
    description: '返回路由下拉树',
    standardSchema: ajaxResultSchema(routeTreeSelectSchema.array()),
  })
  @Can.Anyone()
  @Get('treeselect')
  tree() {
    return this.routes.tree();
  }

  @ApiOperation({ summary: '查询用户可访问路由' })
  @ApiOkResponse({
    description: '返回用户可访问路由树',
    standardSchema: ajaxResultSchema(routeAccessTreeSchema.array()),
  })
  @Can.Anyone()
  @Get('user/:userId')
  accessibleTree(@Param('userId', { schema: idSchema }) userId: number) {
    return this.routes.accessibleTree(userId);
  }

  @ApiOperation({ summary: '查询路由详情' })
  @ApiOkResponse({
    description: '返回路由详情',
    standardSchema: ajaxResultSchema(routeViewSchema),
  })
  @RequirePerm('system:route:query')
  @Get(':routeId')
  findOne(@Param('routeId', { schema: idSchema }) routeId: number) {
    return this.routes.findOne(routeId);
  }

  @ApiOperation({ summary: '新增路由' })
  @ApiOkResponse({ description: '操作成功', standardSchema: ajaxOkSchema })
  @OperLog({ title: '路由管理', businessType: BusinessType.INSERT })
  @RequirePerm('system:route:add')
  @Post()
  @HttpCode(HttpStatus.OK)
  create(@Body({ schema: createRouteSchema }) body: CreateRoute) {
    return this.routes.create(body);
  }

  @ApiOperation({ summary: '保存路由排序' })
  @ApiOkResponse({ description: '操作成功', standardSchema: ajaxOkSchema })
  @OperLog({ title: '保存路由排序', businessType: BusinessType.UPDATE })
  @RequirePerm('system:route:edit')
  @Put('updateSort')
  updateSort(@Body({ schema: updateRouteSortSchema }) body: UpdateRouteSort) {
    return this.routes.updateSort(body);
  }

  @ApiOperation({ summary: '修改路由' })
  @ApiOkResponse({ description: '操作成功', standardSchema: ajaxOkSchema })
  @OperLog({ title: '路由管理', businessType: BusinessType.UPDATE })
  @RequirePerm('system:route:edit')
  @Put()
  update(@Body({ schema: updateRouteSchema }) body: UpdateRoute) {
    return this.routes.update(body);
  }

  @ApiOperation({ summary: '删除路由' })
  @ApiOkResponse({ description: '操作成功', standardSchema: ajaxOkSchema })
  @OperLog({ title: '路由管理', businessType: BusinessType.DELETE })
  @RequirePerm('system:route:remove')
  @Delete(':routeId')
  remove(@Param('routeId', { schema: idSchema }) routeId: number) {
    return this.routes.remove(routeId);
  }
}
