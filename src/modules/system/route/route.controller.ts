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

  @Get('list')
  list(@Query({ schema: routeListQuerySchema }) query: RouteListQuery) {
    return this.routes.list(query);
  }

  @Get('treeselect')
  tree() {
    return this.routes.tree();
  }

  @Get('user/:userId')
  accessibleTree(@Param('userId', { schema: idSchema }) userId: number) {
    return this.routes.accessibleTree(userId);
  }

  @Get(':routeId')
  findOne(@Param('routeId', { schema: idSchema }) routeId: number) {
    return this.routes.findOne(routeId);
  }

  @Post()
  @HttpCode(HttpStatus.OK)
  create(@Body({ schema: createRouteSchema }) body: CreateRoute) {
    return this.routes.create(body);
  }

  @Put('updateSort')
  updateSort(@Body({ schema: updateRouteSortSchema }) body: UpdateRouteSort) {
    return this.routes.updateSort(body);
  }

  @Put()
  update(@Body({ schema: updateRouteSchema }) body: UpdateRoute) {
    return this.routes.update(body);
  }

  @Delete(':routeId')
  remove(@Param('routeId', { schema: idSchema }) routeId: number) {
    return this.routes.remove(routeId);
  }
}
