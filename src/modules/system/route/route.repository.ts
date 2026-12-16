import {
  FilterQuery,
  ref,
  UniqueConstraintViolationException,
} from '@mikro-orm/core';
import { EntityRepository } from '@mikro-orm/mysql';
import { BizException } from '../../../common/errors/biz.exception.js';
import { SystemErrorCodes } from '../error-codes.js';
import { likeContains } from '../../../common/orm/like.js';
import { Permission } from '../permission/permission.entity.js';
import { Route } from './route.entity.js';
import { RouteListQuery } from './route.schemas.js';

export type RouteWrite = {
  parentId: number;
  routeType: string;
  name: string;
  path: string;
  component: string | null;
  title: string;
  icon: string;
  orderNum: number;
  hideInMenu: number;
  permissionId: number | null;
  status: string;
};

export class RouteRepository extends EntityRepository<Route> {
  listAll(): Promise<Route[]> {
    return this.find(
      {},
      {
        populate: ['permission'],
        orderBy: { parentId: 'asc', orderNum: 'asc', routeId: 'asc' },
      },
    );
  }

  findList(query: RouteListQuery): Promise<Route[]> {
    const where: FilterQuery<Route> = {
      ...(query.title ? { title: { $like: likeContains(query.title) } } : {}),
      ...(query.routeType ? { routeType: query.routeType } : {}),
      ...(query.status ? { status: query.status } : {}),
    };
    return this.find(where, {
      populate: ['permission'],
      orderBy: { parentId: 'asc', orderNum: 'asc', routeId: 'asc' },
    });
  }

  findById(routeId: number): Promise<Route | null> {
    return this.findOne(
      { routeId },
      { populate: ['permission'] },
    );
  }

  findByName(name: string): Promise<Route | null> {
    return this.findOne({ name });
  }

  findByParentPath(parentId: number, path: string): Promise<Route | null> {
    return this.findOne({ parentId, path });
  }

  async parentById(): Promise<Map<number, number>> {
    const routes = await this.find(
      {},
      { fields: ['routeId', 'parentId'] },
    );
    return new Map(routes.map((route) => [route.routeId, route.parentId]));
  }

  countChildren(routeId: number): Promise<number> {
    return this.count({ parentId: routeId });
  }

  async add(input: RouteWrite): Promise<Route> {
    const route = this.create(this.scalars(input));
    route.permission = this.permissionRef(input.permissionId);
    try {
      await this.em.flush();
    } catch (error) {
      this.rethrowUnique(error);
    }
    return route;
  }

  async update(routeId: number, input: RouteWrite): Promise<boolean> {
    const route = await this.findById(routeId);
    if (!route) {
      return false;
    }
    this.assign(route, this.scalars(input));
    route.permission = this.permissionRef(input.permissionId);
    try {
      await this.em.flush();
    } catch (error) {
      this.rethrowUnique(error);
    }
    return true;
  }

  async updateOrders(
    pairs: { routeId: number; orderNum: number }[],
  ): Promise<void> {
    await this.em.transactional(async (em) => {
      for (const pair of pairs) {
        await em.nativeUpdate(
          Route,
          { routeId: pair.routeId },
          { orderNum: pair.orderNum },
        );
      }
    });
  }

  deleteById(routeId: number): Promise<number> {
    return this.nativeDelete({ routeId });
  }

  private scalars(input: RouteWrite) {
    return {
      parentId: input.parentId,
      routeType: input.routeType,
      name: input.name,
      path: input.path,
      component: input.component,
      title: input.title,
      icon: input.icon,
      orderNum: input.orderNum,
      hideInMenu: input.hideInMenu,
      status: input.status,
    };
  }

  private permissionRef(permissionId: number | null) {
    return permissionId == null ? null : ref(Permission, permissionId);
  }

  private rethrowUnique(error: unknown): never {
    if (error instanceof UniqueConstraintViolationException) {
      throw new BizException(SystemErrorCodes.ROUTE_NAME_OR_PATH_DUPLICATE);
    }
    throw error;
  }
}
