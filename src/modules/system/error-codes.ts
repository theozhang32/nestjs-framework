import { ErrorCode } from '../../common/errors/error-code.js';

/**
 * System 业务错误码：占用 [1_002_000_000, 1_003_000_000)
 * auth 在 modules/auth；本文件覆盖 system 子模块。
 */
export const SystemErrorCodes = {
  // ========== 路由/菜单 1_002_001_xxx ==========
  ROUTE_HAS_CHILDREN: new ErrorCode(1_002_001_000, '存在子路由，不允许删除'),
  ROUTE_NOT_EXISTS: new ErrorCode(1_002_001_001, '路由不存在'),
  ROUTE_COMPONENT_REQUIRED: new ErrorCode(
    1_002_001_002,
    '页面路由需要填写组件',
  ),
  ROUTE_EXTERNAL_URL_INVALID: new ErrorCode(
    1_002_001_003,
    '外链地址需以 http:// 或 https:// 开头',
  ),
  ROUTE_NAME_DUPLICATE: new ErrorCode(1_002_001_004, '路由名称已存在'),
  ROUTE_PATH_DUPLICATE: new ErrorCode(1_002_001_005, '同级路由地址已存在'),
  ROUTE_PARENT_NOT_EXISTS: new ErrorCode(1_002_001_006, '上级路由不存在'),
  ROUTE_PARENT_MUST_BE_DIR: new ErrorCode(1_002_001_007, '上级路由必须是目录'),
  ROUTE_PARENT_ERROR: new ErrorCode(
    1_002_001_008,
    '上级路由不能选择自己或子路由',
  ),
  ROUTE_NAME_OR_PATH_DUPLICATE: new ErrorCode(
    1_002_001_009,
    '路由名称或同级路径已存在',
  ),

  // ========== 角色 1_002_002_xxx ==========
  ROLE_NOT_EXISTS: new ErrorCode(1_002_002_000, '角色不存在'),
  ROLE_ALREADY_ASSIGNED: new ErrorCode(1_002_002_001, '{}已分配,不能删除'),
  ROLE_NOT_EXISTS_OR_DELETED: new ErrorCode(
    1_002_002_002,
    '角色不存在或已删除',
  ),
  ROLE_ADMIN_ASSIGN_DENIED: new ErrorCode(
    1_002_002_003,
    '不允许分配超级管理员角色',
  ),
  ROLE_DATA_SCOPE_OVER: new ErrorCode(
    1_002_002_004,
    '不允许分配超出自身的数据权限',
  ),
  ROLE_PERM_OVER: new ErrorCode(1_002_002_005, '不允许分配超出自身的权限'),
  ROLE_NO_ACCESS: new ErrorCode(1_002_002_006, '没有权限访问角色数据！'),
  ROLE_ADMIN_OPERATE_DENIED: new ErrorCode(
    1_002_002_007,
    '不允许操作超级管理员角色',
  ),
  ROLE_NAME_DUPLICATE: new ErrorCode(1_002_002_008, '角色名称「{}」已存在'),
  ROLE_KEY_DUPLICATE: new ErrorCode(1_002_002_009, '角色编码「{}」已存在'),
  ROLE_NAME_OR_KEY_DUPLICATE: new ErrorCode(
    1_002_002_010,
    '角色名称或角色编码已存在',
  ),

  // ========== 用户 1_002_003_xxx ==========
  USER_IMPORT_EMPTY: new ErrorCode(1_002_003_000, '导入用户数据不能为空！'),
  USER_IMPORT_FAILED: new ErrorCode(
    1_002_003_001,
    '很抱歉，导入失败！共 {} 条数据格式不正确，错误如下：{}',
  ),
  USER_SELF_DELETE_DENIED: new ErrorCode(1_002_003_002, '当前用户不能删除'),
  USER_NOT_EXISTS: new ErrorCode(1_002_003_003, '用户不存在'),
  USER_PROFILE_UPDATE_FAILED: new ErrorCode(
    1_002_003_004,
    '修改个人信息异常，请联系管理员',
  ),
  USER_OLD_PASSWORD_WRONG: new ErrorCode(
    1_002_003_005,
    '修改密码失败，旧密码错误',
  ),
  USER_PASSWORD_SAME: new ErrorCode(1_002_003_006, '新密码不能与旧密码相同'),
  USER_PASSWORD_UPDATE_FAILED: new ErrorCode(
    1_002_003_007,
    '修改密码异常，请联系管理员',
  ),
  USER_ADMIN_OPERATE_DENIED: new ErrorCode(
    1_002_003_008,
    '不允许操作超级管理员用户',
  ),
  USER_NO_ACCESS: new ErrorCode(1_002_003_009, '没有权限访问用户数据！'),
  USER_USERNAME_EXISTS: new ErrorCode(1_002_003_010, '登录账号「{}」已存在'),
  USER_PHONE_EXISTS: new ErrorCode(1_002_003_011, '手机号码「{}」已存在'),
  USER_EMAIL_EXISTS: new ErrorCode(1_002_003_012, '邮箱账号「{}」已存在'),
  USER_NOT_EXISTS_OR_DELETED: new ErrorCode(
    1_002_003_013,
    '用户不存在或已删除',
  ),

  // ========== 部门 1_002_004_xxx ==========
  DEPT_PARENT_SELF: new ErrorCode(
    1_002_004_000,
    '修改部门「{}」失败，上级部门不能是自己',
  ),
  DEPT_HAS_ENABLED_CHILDREN: new ErrorCode(
    1_002_004_001,
    '该部门包含未停用的子部门！',
  ),
  DEPT_HAS_CHILDREN: new ErrorCode(1_002_004_002, '存在下级部门,不允许删除'),
  DEPT_HAS_USERS: new ErrorCode(1_002_004_003, '部门存在用户,不允许删除'),
  DEPT_NO_ACCESS: new ErrorCode(1_002_004_004, '没有权限访问部门数据！'),
  DEPT_NOT_EXISTS: new ErrorCode(1_002_004_005, '部门不存在'),
  DEPT_PARENT_NOT_EXISTS: new ErrorCode(1_002_004_006, '上级部门不存在'),
  DEPT_PARENT_DISABLED: new ErrorCode(1_002_004_007, '部门停用，不允许新增'),
  DEPT_NAME_DUPLICATE: new ErrorCode(
    1_002_004_008,
    '{}部门「{}」失败，部门名称已存在',
  ),
  DEPT_PARENT_IS_CHILD: new ErrorCode(
    1_002_004_009,
    '上级部门不能是自己的子部门',
  ),
  DEPT_NOT_EXISTS_OR_DELETED: new ErrorCode(
    1_002_004_010,
    '部门不存在或已删除',
  ),

  // ========== 岗位 1_002_005_xxx ==========
  POST_ALREADY_ASSIGNED: new ErrorCode(1_002_005_000, '{}已分配,不能删除'),
  POST_NOT_EXISTS: new ErrorCode(1_002_005_001, '岗位不存在'),
  POST_NAME_DUPLICATE: new ErrorCode(
    1_002_005_002,
    '{}岗位「{}」失败，岗位名称已存在',
  ),
  POST_CODE_DUPLICATE: new ErrorCode(
    1_002_005_003,
    '{}岗位「{}」失败，岗位编码已存在',
  ),

  // ========== 字典类型 1_002_006_xxx ==========
  DICT_TYPE_ALREADY_ASSIGNED: new ErrorCode(
    1_002_006_000,
    '{}已分配,不能删除',
  ),
  DICT_TYPE_NOT_EXISTS: new ErrorCode(1_002_006_001, '字典类型不存在'),
  DICT_TYPE_DUPLICATE: new ErrorCode(
    1_002_006_002,
    '{}字典「{}」失败，字典类型已存在',
  ),
  DICT_TYPE_EXISTS: new ErrorCode(1_002_006_003, '字典类型已存在'),

  // ========== 字典数据 1_002_007_xxx ==========
  DICT_DATA_NOT_EXISTS: new ErrorCode(1_002_007_000, '字典数据不存在'),
  DICT_DATA_VALUE_DUPLICATE: new ErrorCode(
    1_002_007_001,
    '{}字典数据「{}」失败，字典值在该字典类型内已存在',
  ),
  DICT_DATA_VALUE_EXISTS: new ErrorCode(
    1_002_007_002,
    '字典值在该字典类型内已存在',
  ),

  // ========== 参数配置 1_002_009_xxx ==========
  CONFIG_BUILTIN_DELETE_DENIED: new ErrorCode(
    1_002_009_000,
    '内置参数【{}】不能删除 ',
  ),
  CONFIG_NOT_EXISTS: new ErrorCode(1_002_009_001, '参数不存在'),
  CONFIG_KEY_DUPLICATE: new ErrorCode(
    1_002_009_002,
    '{}参数「{}」失败，参数键名已存在',
  ),
  CONFIG_KEY_EXISTS: new ErrorCode(1_002_009_003, '参数键名已存在'),

  // ========== 权限 1_002_010_xxx ==========
  PERMISSION_CODE_DUPLICATE: new ErrorCode(1_002_010_000, '权限码已存在'),
  PERMISSION_ASSIGNED_TO_ROUTE: new ErrorCode(
    1_002_010_001,
    '权限「{}」已分配给路由，不能删除',
  ),
  PERMISSION_NOT_EXISTS: new ErrorCode(1_002_010_002, '权限不存在'),

  // ========== 定时任务 1_002_030_xxx ==========
  JOB_NOT_EXISTS: new ErrorCode(1_002_030_000, '任务不存在'),
  JOB_NOT_EXISTS_OR_EXPIRED: new ErrorCode(
    1_002_030_001,
    '任务不存在或已过期！',
  ),
  JOB_CRON_INVALID: new ErrorCode(1_002_030_002, '{}'),
  JOB_INVOKE_TARGET_INVALID: new ErrorCode(1_002_030_003, '{}'),

  // ========== 调度日志 1_002_031_xxx ==========
  JOB_LOG_NOT_EXISTS: new ErrorCode(1_002_031_000, '调度日志不存在'),
} as const;
