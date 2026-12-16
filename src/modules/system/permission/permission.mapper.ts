import { Permission } from './permission.entity.js';

export type PermissionView = {
  permissionId: number;
  code: string;
  name: string;
  status: string;
};

export function toPermissionView(permission: Permission): PermissionView {
  return {
    permissionId: permission.permissionId,
    code: permission.code,
    name: permission.name,
    status: permission.status,
  };
}
