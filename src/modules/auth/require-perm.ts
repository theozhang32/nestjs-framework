import { Can } from '@nestjs/authorization';
import { PermissionPolicy } from './permission.policy.js';

/** 路由级权限码检查：`@RequirePerm('system:user:list')` */
export function RequirePerm(code: string) {
  return Can(PermissionPolicy, 'code', () => [code]);
}
