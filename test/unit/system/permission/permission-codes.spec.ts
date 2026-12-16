import { resolvePermissionCodes } from '../../../../src/modules/system/permission/permission-codes.js';

const catalog = [
  { code: 'system:user:list', status: '0' },
  { code: 'system:user:add', status: '0' },
  { code: 'system:role:list', status: '1' },
];

describe('resolvePermissionCodes', () => {
  it('超管展开全部启用权限码，不看角色上挂的权限', () => {
    const codes = resolvePermissionCodes(
      [
        {
          status: '0',
          delFlag: '0',
          isRoot: 1,
          permissions: [],
        },
      ],
      catalog,
    );
    expect(codes).toEqual(['system:user:list', 'system:user:add']);
  });

  it('停用角色、已删角色和停用权限码不计入', () => {
    const codes = resolvePermissionCodes(
      [
        {
          status: '1',
          delFlag: '0',
          isRoot: 0,
          permissions: [{ code: 'system:user:list', status: '0' }],
        },
        {
          status: '0',
          delFlag: '2',
          isRoot: 0,
          permissions: [{ code: 'system:user:add', status: '0' }],
        },
        {
          status: '0',
          delFlag: '0',
          isRoot: 0,
          permissions: [
            { code: 'system:user:list', status: '0' },
            { code: 'system:role:list', status: '1' },
            { code: 'system:user:list', status: '0' },
          ],
        },
      ],
      catalog,
    );
    expect(codes).toEqual(['system:user:list']);
  });
});
