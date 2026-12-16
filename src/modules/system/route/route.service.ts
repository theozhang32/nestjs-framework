import { Injectable } from '@nestjs/common';
import { BizException } from '../../../common/errors/biz.exception.js';
import { SystemErrorCodes } from '../error-codes.js';
import { buildTreeSelect, TreeSelect } from '../../../common/tree.js';
import { PermissionService } from '../permission/permission.service.js';
import { accessibleRouteTree, parentLinkProblem, RouteTreeNode } from './route-access.js';
import { toRouteAccessNode, toRouteView, RouteView } from './route.mapper.js';
import { RouteRepository } from './route.repository.js';
import {
  CreateRoute,
  RouteListQuery,
  UpdateRoute,
  UpdateRouteSort,
} from './route.schemas.js';

@Injectable()
export class RouteService {
  constructor(
    private readonly routes: RouteRepository,
    private readonly permissions: PermissionService,
  ) {}

  /** 按条件查询路由列表。 */
  async list(query: RouteListQuery): Promise<RouteView[]> {
    const rows = await this.routes.findList(query);
    return rows.map(toRouteView);
  }

  /** 查询路由详情。 */
  async findOne(routeId: number): Promise<RouteView> {
    return toRouteView(await this.require(routeId));
  }

  /** 查询全部路由组成的下拉树。 */
  async tree(): Promise<TreeSelect[]> {
    const rows = await this.routes.listAll();
    return buildTreeSelect(
      rows.map((route) => ({
        id: route.routeId,
        parentId: route.parentId,
        label: route.title,
        disabled: route.status !== '0',
        order: route.orderNum,
      })),
    );
  }

  /** 某个用户登录后应拿到的路由树（对应若依 getRouters，按权限码过滤）。 */
  async accessibleTree(userId: number): Promise<RouteTreeNode[]> {
    const [rows, codes] = await Promise.all([
      this.routes.listAll(),
      this.permissions.codesForUser(userId),
    ]);
    return accessibleRouteTree(
      rows.map(toRouteAccessNode),
      new Set(codes),
    );
  }

  /** 新增路由。 */
  async create(input: CreateRoute): Promise<void> {
    const write = await this.normalize(input);
    await this.assertUnique(write.name, write.parentId, write.path);
    await this.assertParent(undefined, write.parentId);
    await this.routes.add(write);
  }

  /** 修改路由。 */
  async update(input: UpdateRoute): Promise<void> {
    await this.require(input.routeId);
    const write = await this.normalize(input);
    await this.assertUnique(write.name, write.parentId, write.path, input.routeId);
    await this.assertParent(input.routeId, write.parentId);
    await this.routes.update(input.routeId, write);
  }

  /** 批量保存路由显示顺序。 */
  async updateSort(pairs: UpdateRouteSort): Promise<void> {
    for (const pair of pairs) {
      await this.require(pair.routeId);
    }
    await this.routes.updateOrders(pairs);
  }

  /** 删除路由。 */
  async remove(routeId: number): Promise<void> {
    await this.require(routeId);
    const children = await this.routes.countChildren(routeId);
    if (children > 0) {
      throw new BizException(SystemErrorCodes.ROUTE_HAS_CHILDREN);
    }
    await this.routes.deleteById(routeId);
  }

  private async require(routeId: number) {
    const route = await this.routes.findById(routeId);
    if (!route) {
      throw new BizException(SystemErrorCodes.ROUTE_NOT_EXISTS);
    }
    return route;
  }

  private async normalize(input: CreateRoute) {
    const component =
      input.routeType === 'page' ? (input.component?.trim() ?? '') : null;
    if (input.routeType === 'page' && !component) {
      throw new BizException(SystemErrorCodes.ROUTE_COMPONENT_REQUIRED);
    }
    if (input.routeType === 'link' && !/^https?:\/\//i.test(input.path)) {
      throw new BizException(SystemErrorCodes.ROUTE_EXTERNAL_URL_INVALID);
    }
    const permissionId = input.permissionId ?? null;
    if (permissionId != null) {
      await this.permissions.findOne(permissionId);
    }
    return {
      parentId: input.parentId,
      routeType: input.routeType,
      name: input.name,
      path: input.path,
      component: component || null,
      title: input.title,
      icon: input.icon,
      orderNum: input.orderNum,
      hideInMenu: input.hideInMenu,
      permissionId,
      status: input.status,
    };
  }

  private async assertUnique(
    name: string,
    parentId: number,
    path: string,
    routeId?: number,
  ) {
    const byName = await this.routes.findByName(name);
    if (byName && byName.routeId !== routeId) {
      throw new BizException(SystemErrorCodes.ROUTE_NAME_DUPLICATE);
    }
    const byPath = await this.routes.findByParentPath(parentId, path);
    if (byPath && byPath.routeId !== routeId) {
      throw new BizException(SystemErrorCodes.ROUTE_PATH_DUPLICATE);
    }
  }

  private async assertParent(routeId: number | undefined, parentId: number) {
    const parents = await this.routes.parentById();
    if (parentId !== 0) {
      const parent = await this.routes.findById(parentId);
      if (!parent) {
        throw new BizException(SystemErrorCodes.ROUTE_PARENT_NOT_EXISTS);
      }
      if (parent.routeType !== 'group') {
        throw new BizException(SystemErrorCodes.ROUTE_PARENT_MUST_BE_DIR);
      }
    }
    const problem = parentLinkProblem(routeId, parentId, parents);
    if (problem === 'cycle') {
      throw new BizException(SystemErrorCodes.ROUTE_PARENT_ERROR);
    }
    if (problem === 'missing') {
      throw new BizException(SystemErrorCodes.ROUTE_PARENT_NOT_EXISTS);
    }
  }
}
