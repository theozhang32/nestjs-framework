# RuoYi-Vue → NestJS API 契约

对照源：本仓库 `ruoyi/`（RuoYi-Vue v3.9.2）。Nest 侧须与下列路径、权限、字段名一致。

约定（全局）：

| 项 | 值 |
| :--- | :--- |
| 成功码 | `code = 0` |
| 失败码 | body.`code` 为业务错误码（如 `401` / `403` / `500`），不是 HTTP 状态码；体为 `{ code, msg }` |
| HTTP 状态 | 业务接口统一 `200`，前端只看 body.`code` |
| 普通响应 | `{ code, msg, data? }`；登录成功另有顶层 `token` |
| 列表响应 | `{ code, msg, rows, total }`（`TableDataInfo`） |
| 认证 | 头 `Authorization: Bearer <token>` |
| 分页查询 | `pageNum`、`pageSize`、`orderByColumn`、`isAsc` |
| 时间格式 | `yyyy-MM-dd HH:mm:ss` |
| 超管权限 | `*:*:*` 放行 |
| 数据范围 | `1` 全部 / `2` 自定义 / `3` 本部门 / `4` 本部门及以下 / `5` 仅本人 |

公共基类字段（多数实体继承，响应中常出现）：`createBy`、`createTime`、`updateBy`、`updateTime`、`remark`、`params`。

树节点 `TreeSelect`：`id`、`label`、`disabled`、`children[]`。

导出类接口：`POST …/export`，响应为 Excel 文件流（非 JSON）。

---

## 1.2 匿名接口名单

无需登录即可访问：

| 方法 | 路径 | 说明 |
| :--- | :--- | :--- |
| `POST` | `/login` | 登录 |
| `POST` | `/register` | 注册（受参数 `sys.account.registerUser` 控制） |
| `GET` | `/captchaImage` | 验证码 |
| `POST` | `/logout` | 登出（无 token 也返回成功） |
| `GET` | `/api/docs` | Swagger UI（Nest） |
| `GET` | `/api/docs-json` | OpenAPI JSON（Nest） |

其余路径默认需 Bearer。`GET /health` 若作为探活可匿名，不在业务契约内。

---

## 1.1 接口对照表

### 阶段 3：认证与个人中心

#### `GET /captchaImage`

- 权限：匿名
- 查询 / 体：无
- 响应字段：`code`、`msg`、`captchaEnabled`；开启时另有 `uuid`、`img`（Base64 图，无 `data:` 前缀）

#### `POST /login`

- 权限：匿名
- 体：`username`、`password`、`code`、`uuid`
- 响应：`{ code, msg, token }`（`token` 在顶层，不在 `data`）

#### `POST /register`

- 权限：匿名
- 体：`username`、`password`、`confirmPassword`、`code`、`uuid`（`RegisterBody`）
- 响应：`{ code, msg }`；未开放注册时 `msg` 为「当前系统没有开启注册功能！」

#### `POST /logout`

- 权限：匿名（有 token 则清会话）
- 响应：`{ code, msg }`

#### `POST /unlockscreen`

- 权限：登录
- 体：`{ password }`
- 响应：`{ code, msg }`

#### `GET /getInfo`

- 权限：登录
- 响应顶层字段：
  - `user`：用户对象（见下方 SysUser；含 `dept`、`roles`；`password` 不回传或为空）
  - `roles`：`string[]` 角色权限字（如 `admin`）
  - `permissions`：`string[]` 菜单权限字（超管为 `*:*:*`）
  - `pwdChrtype`：string，来自 `sys.account.chrtype`，默认 `"0"`
  - `isDefaultModifyPwd`：boolean
  - `isPasswordExpired`：boolean

#### `GET /getRouters`

- 权限：登录
- 响应 `data`：`RouterVo[]`
  - `name`、`path`、`hidden`、`redirect`、`component`、`query`、`alwaysShow`、`meta`、`children`
  - `meta`：`title`、`icon`、`noCache`、`link`

#### `GET /system/user/profile`

- 权限：登录
- 响应：`data` 为当前用户；另有顶层 `roleGroup`、`postGroup`（逗号分隔字符串）

#### `PUT /system/user/profile`

- 权限：登录
- 体：`nickName`、`email`、`phonenumber`、`sex`
- 响应：`{ code, msg }`

#### `PUT /system/user/profile/updatePwd`

- 权限：登录
- 体：`{ oldPassword, newPassword }`
- 响应：`{ code, msg }`

#### `POST /system/user/profile/avatar`

- 权限：登录
- 体：`multipart/form-data`，字段名 `avatarfile`
- 响应：`{ code, msg, imgUrl }`

#### 通用上传下载（阶段 2 已列，认证后可用）

| 方法 | 路径 | 权限 | 说明 |
| :--- | :--- | :--- | :--- |
| `GET` | `/common/download` | 登录 | 查询：`fileName`、`delete`；文件流 |
| `POST` | `/common/upload` | 登录 | `multipart` 字段 `file`；响应 `url`、`fileName`、`newFileName`、`originalFilename` |
| `POST` | `/common/uploads` | 登录 | 多文件；响应 `urls`、`fileNames`、`newFileNames`、`originalFilenames`（逗号拼接） |
| `GET` | `/common/download/resource` | 登录 | 查询：`resource`；文件流 |

---

### 阶段 4：权限（部门 / 岗位 / 菜单 / 角色 / 用户）

#### 实体字段

**SysUser**：`userId`、`deptId`、`userName`、`nickName`、`email`、`phonenumber`、`sex`、`avatar`、`password`、`status`、`delFlag`、`loginIp`、`loginDate`、`pwdUpdateDate`、`dept`、`roles`、`roleIds`、`postIds`、`roleId` + 基类字段。

**SysDept**：`deptId`、`parentId`、`ancestors`、`deptName`、`orderNum`、`leader`、`phone`、`email`、`status`、`delFlag`、`parentName`、`children`。

**SysPost**：`postId`、`postCode`、`postName`、`postSort`、`status`。

**SysMenu**：`menuId`、`menuName`、`parentName`、`parentId`、`orderNum`、`path`、`component`、`query`、`routeName`、`isFrame`、`isCache`、`menuType`（`M` 目录 / `C` 菜单 / `F` 按钮）、`visible`、`status`、`perms`、`icon`、`children`。

**SysRole**：`roleId`、`roleName`、`roleKey`、`roleSort`、`dataScope`、`menuCheckStrictly`、`deptCheckStrictly`、`status`、`delFlag`、`menuIds`、`deptIds`、`permissions`。

#### 部门 `/system/dept`

| 方法 | 路径 | 权限 | 查询/体 | 响应 |
| :--- | :--- | :--- | :--- | :--- |
| `GET` | `/system/dept/list` | `system:dept:list` | 查询：`deptName`、`status` 等 | `{ code, msg, data: SysDept[] }`（非分页） |
| `GET` | `/system/dept/list/exclude/{deptId}` | `system:dept:list` | — | `data: SysDept[]`（排除自身及子孙） |
| `GET` | `/system/dept/{deptId}` | `system:dept:query` | — | `data: SysDept` |
| `POST` | `/system/dept` | `system:dept:add` | 体：SysDept | `{ code, msg }` |
| `PUT` | `/system/dept` | `system:dept:edit` | 体：SysDept | `{ code, msg }` |
| `PUT` | `/system/dept/updateSort` | `system:dept:edit` | 体：`{ deptIds, orderNums }`（逗号分隔字符串） | `{ code, msg }` |
| `DELETE` | `/system/dept/{deptId}` | `system:dept:remove` | — | `{ code, msg }`；有子部门/用户时 warn |

#### 岗位 `/system/post`

| 方法 | 路径 | 权限 | 查询/体 | 响应 |
| :--- | :--- | :--- | :--- | :--- |
| `GET` | `/system/post/list` | `system:post:list` | 分页 + `postCode`、`postName`、`status` | `{ code, msg, rows, total }` |
| `POST` | `/system/post/export` | `system:post:export` | 同列表过滤 | Excel |
| `GET` | `/system/post/{postId}` | `system:post:query` | — | `data: SysPost` |
| `POST` | `/system/post` | `system:post:add` | 体：SysPost | `{ code, msg }` |
| `PUT` | `/system/post` | `system:post:edit` | 体：SysPost | `{ code, msg }` |
| `DELETE` | `/system/post/{postIds}` | `system:post:remove` | 路径多 id 逗号分隔 | `{ code, msg }` |
| `GET` | `/system/post/optionselect` | 登录 | — | `data: SysPost[]` |

#### 菜单 `/system/menu`

| 方法 | 路径 | 权限 | 查询/体 | 响应 |
| :--- | :--- | :--- | :--- | :--- |
| `GET` | `/system/menu/list` | `system:menu:list` | `menuName`、`visible`、`status` | `data: SysMenu[]` |
| `GET` | `/system/menu/{menuId}` | `system:menu:query` | — | `data: SysMenu` |
| `GET` | `/system/menu/treeselect` | 登录 | 可选菜单过滤 | `data: TreeSelect[]` |
| `GET` | `/system/menu/roleMenuTreeselect/{roleId}` | 登录 | — | `checkedKeys: number[]`、`menus: TreeSelect[]` |
| `POST` | `/system/menu` | `system:menu:add` | 体：SysMenu | `{ code, msg }` |
| `PUT` | `/system/menu` | `system:menu:edit` | 体：SysMenu | `{ code, msg }` |
| `PUT` | `/system/menu/updateSort` | `system:menu:edit` | 体：`{ menuIds, orderNums }` | `{ code, msg }` |
| `DELETE` | `/system/menu/{menuId}` | `system:menu:remove` | — | `{ code, msg }`；有子菜单不可删 |

#### 角色 `/system/role`

| 方法 | 路径 | 权限 | 查询/体 | 响应 |
| :--- | :--- | :--- | :--- | :--- |
| `GET` | `/system/role/list` | `system:role:list` | 分页 + `roleName`、`roleKey`、`status` | `{ code, msg, rows, total }` |
| `POST` | `/system/role/export` | `system:role:export` | 同列表 | Excel |
| `GET` | `/system/role/{roleId}` | `system:role:query` | — | `data: SysRole` |
| `POST` | `/system/role` | `system:role:add` | 体：SysRole（含 `menuIds`） | `{ code, msg }` |
| `PUT` | `/system/role` | `system:role:edit` | 体：SysRole | `{ code, msg }` |
| `PUT` | `/system/role/dataScope` | `system:role:edit` | 体：`roleId`、`dataScope`、`deptIds`、`deptCheckStrictly` | `{ code, msg }` |
| `PUT` | `/system/role/changeStatus` | `system:role:edit` | 体：`roleId`、`status` | `{ code, msg }` |
| `DELETE` | `/system/role/{roleIds}` | `system:role:remove` | — | `{ code, msg }` |
| `GET` | `/system/role/optionselect` | `system:role:query` | — | `data: SysRole[]` |
| `GET` | `/system/role/authUser/allocatedList` | `system:role:list` | 分页 + `roleId`、`userName`、`phonenumber` | `{ code, msg, rows, total }` |
| `GET` | `/system/role/authUser/unallocatedList` | `system:role:list` | 同上 | `{ code, msg, rows, total }` |
| `PUT` | `/system/role/authUser/cancel` | `system:role:edit` | 体：`{ userId, roleId }` | `{ code, msg }` |
| `PUT` | `/system/role/authUser/cancelAll` | `system:role:edit` | 查询/表单：`roleId`、`userIds` | `{ code, msg }` |
| `PUT` | `/system/role/authUser/selectAll` | `system:role:edit` | 查询/表单：`roleId`、`userIds` | `{ code, msg }` |
| `GET` | `/system/role/deptTree/{roleId}` | `system:role:query` | — | `checkedKeys: number[]`、`depts: TreeSelect[]` |

#### 用户 `/system/user`

| 方法 | 路径 | 权限 | 查询/体 | 响应 |
| :--- | :--- | :--- | :--- | :--- |
| `GET` | `/system/user/list` | `system:user:list` | 分页 + `userName`、`phonenumber`、`status`、`deptId`、`params.beginTime`、`params.endTime`；带数据权限 | `{ code, msg, rows, total }` |
| `POST` | `/system/user/export` | `system:user:export` | 同列表 | Excel |
| `POST` | `/system/user/importData` | `system:user:import` | `multipart`：`file`、`updateSupport` | `{ code, msg }`（msg 为导入结果文案） |
| `POST` | `/system/user/importTemplate` | 登录 | — | Excel 模板 |
| `GET` | `/system/user/` | `system:user:query` | — | `roles`、`posts`（下拉；无 `data`） |
| `GET` | `/system/user/{userId}` | `system:user:query` | — | `data: SysUser`、`postIds`、`roleIds`、`roles`、`posts` |
| `POST` | `/system/user` | `system:user:add` | 体：SysUser（含 `roleIds`、`postIds`、`password`） | `{ code, msg }` |
| `PUT` | `/system/user` | `system:user:edit` | 体：SysUser | `{ code, msg }` |
| `DELETE` | `/system/user/{userIds}` | `system:user:remove` | — | `{ code, msg }`；不可删自己 |
| `PUT` | `/system/user/resetPwd` | `system:user:resetPwd` | 体：`{ userId, password }` | `{ code, msg }` |
| `PUT` | `/system/user/changeStatus` | `system:user:edit` | 体：`{ userId, status }` | `{ code, msg }` |
| `GET` | `/system/user/authRole/{userId}` | `system:user:query` | — | `user`、`roles` |
| `PUT` | `/system/user/authRole` | `system:user:edit` | 查询/表单：`userId`、`roleIds` | `{ code, msg }` |
| `GET` | `/system/user/deptTree` | `system:user:list` | 可选部门过滤 | `data: TreeSelect[]` |

不可删除或停用当前登录用户与 `admin`（`userId = 1`）。

---

### 阶段 5：字典 / 参数 / 通知

#### 实体字段

**SysDictType**：`dictId`、`dictName`、`dictType`、`status`。

**SysDictData**：`dictCode`、`dictSort`、`dictLabel`、`dictValue`、`dictType`、`cssClass`、`listClass`、`isDefault`、`status`。

**SysConfig**：`configId`、`configName`、`configKey`、`configValue`、`configType`（`Y` 内置不可删）。

**SysNotice**：`noticeId`、`noticeTitle`、`noticeType`、`noticeContent`、`status`、`isRead`。

#### 字典类型 `/system/dict/type`

| 方法 | 路径 | 权限 | 查询/体 | 响应 |
| :--- | :--- | :--- | :--- | :--- |
| `GET` | `/system/dict/type/list` | `system:dict:list` | 分页 + `dictName`、`dictType`、`status` | `{ code, msg, rows, total }` |
| `POST` | `/system/dict/type/export` | `system:dict:export` | 同列表 | Excel |
| `GET` | `/system/dict/type/{dictId}` | `system:dict:query` | — | `data: SysDictType` |
| `POST` | `/system/dict/type` | `system:dict:add` | 体：SysDictType | `{ code, msg }` |
| `PUT` | `/system/dict/type` | `system:dict:edit` | 体：SysDictType | `{ code, msg }` |
| `DELETE` | `/system/dict/type/{dictIds}` | `system:dict:remove` | — | `{ code, msg }` |
| `DELETE` | `/system/dict/type/refreshCache` | `system:dict:remove` | — | `{ code, msg }` |
| `GET` | `/system/dict/type/optionselect` | 登录 | — | `data: SysDictType[]` |

#### 字典数据 `/system/dict/data`

| 方法 | 路径 | 权限 | 查询/体 | 响应 |
| :--- | :--- | :--- | :--- | :--- |
| `GET` | `/system/dict/data/list` | `system:dict:list` | 分页 + `dictType`、`dictLabel`、`status` | `{ code, msg, rows, total }` |
| `POST` | `/system/dict/data/export` | `system:dict:export` | 同列表 | Excel |
| `GET` | `/system/dict/data/{dictCode}` | `system:dict:query` | — | `data: SysDictData` |
| `GET` | `/system/dict/data/type/{dictType}` | 登录 | — | `data: SysDictData[]`（走缓存 `sys_dict:{dictType}`） |
| `POST` | `/system/dict/data` | `system:dict:add` | 体：SysDictData | `{ code, msg }` |
| `PUT` | `/system/dict/data` | `system:dict:edit` | 体：SysDictData | `{ code, msg }` |
| `DELETE` | `/system/dict/data/{dictCodes}` | `system:dict:remove` | — | `{ code, msg }` |

#### 参数 `/system/config`

| 方法 | 路径 | 权限 | 查询/体 | 响应 |
| :--- | :--- | :--- | :--- | :--- |
| `GET` | `/system/config/list` | `system:config:list` | 分页 + `configName`、`configKey`、`configType` | `{ code, msg, rows, total }` |
| `POST` | `/system/config/export` | `system:config:export` | 同列表 | Excel |
| `GET` | `/system/config/{configId}` | `system:config:query` | — | `data: SysConfig` |
| `GET` | `/system/config/configKey/{configKey}` | 登录 | — | `data` 为配置值字符串 |
| `POST` | `/system/config` | `system:config:add` | 体：SysConfig | `{ code, msg }` |
| `PUT` | `/system/config` | `system:config:edit` | 体：SysConfig | `{ code, msg }` |
| `DELETE` | `/system/config/{configIds}` | `system:config:remove` | — | `{ code, msg }` |
| `DELETE` | `/system/config/refreshCache` | `system:config:remove` | — | `{ code, msg }` |

#### 通知公告 `/system/notice`

| 方法 | 路径 | 权限 | 查询/体 | 响应 |
| :--- | :--- | :--- | :--- | :--- |
| `GET` | `/system/notice/list` | `system:notice:list` | 分页 + `noticeTitle`、`noticeType`、`createBy` | `{ code, msg, rows, total }` |
| `GET` | `/system/notice/{noticeId}` | 登录 | — | `data: SysNotice` |
| `POST` | `/system/notice` | `system:notice:add` | 体：SysNotice | `{ code, msg }` |
| `PUT` | `/system/notice` | `system:notice:edit` | 体：SysNotice | `{ code, msg }` |
| `DELETE` | `/system/notice/{noticeIds}` | `system:notice:remove` | — | `{ code, msg }` |
| `GET` | `/system/notice/listTop` | 登录 | — | `data: SysNotice[]`（最多 5，含 `isRead`）、顶层 `unreadCount` |
| `POST` | `/system/notice/markRead` | 登录 | 表单/查询：`noticeId` | `{ code, msg }` |
| `POST` | `/system/notice/markReadAll` | 登录 | 表单/查询：`ids`（逗号分隔） | `{ code, msg }` |
| `GET` | `/system/notice/readUsers/list` | `system:notice:list` | 分页 + `noticeId`、`searchValue` | `{ code, msg, rows, total }` |

---

### 阶段 6：监控

#### 实体字段

**SysOperLog**：`operId`、`title`、`businessType`、`businessTypes`、`method`、`requestMethod`、`operatorType`、`operName`、`deptName`、`operUrl`、`operIp`、`operLocation`、`operParam`、`jsonResult`、`status`、`errorMsg`、`operTime`、`costTime`。

**SysLogininfor**：`infoId`、`userName`、`status`、`ipaddr`、`loginLocation`、`browser`、`os`、`msg`、`loginTime`。

**SysUserOnline**：`tokenId`、`deptName`、`userName`、`ipaddr`、`loginLocation`、`browser`、`os`、`loginTime`。

**Server**：`cpu`、`mem`、`jvm`、`sys`、`sysFiles`。

- `cpu`：`cpuNum`、`total`、`sys`、`used`、`wait`、`free`
- `mem`：`total`、`used`、`free`
- `jvm`：`total`、`max`、`free`、`version`、`home`（另有运行时计算字段如 `used`、`usage`、`name`、`startTime`、`runTime`、`inputArgs` 以 Java getter 为准）
- `sys`：`computerName`、`computerIp`、`userDir`、`osName`、`osArch`
- `sysFiles[]`：`dirName`、`sysTypeName`、`typeName`、`total`、`free`、`used`、`usage`

#### 操作日志 `/monitor/operlog`

| 方法 | 路径 | 权限 | 查询/体 | 响应 |
| :--- | :--- | :--- | :--- | :--- |
| `GET` | `/monitor/operlog/list` | `monitor:operlog:list` | 分页 + `title`、`operName`、`businessType`、`status`、时间范围 | `{ code, msg, rows, total }` |
| `POST` | `/monitor/operlog/export` | `monitor:operlog:export` | 同列表 | Excel |
| `DELETE` | `/monitor/operlog/{operIds}` | `monitor:operlog:remove` | — | `{ code, msg }` |
| `DELETE` | `/monitor/operlog/clean` | `monitor:operlog:remove` | — | `{ code, msg }` |

#### 登录日志 `/monitor/logininfor`

| 方法 | 路径 | 权限 | 查询/体 | 响应 |
| :--- | :--- | :--- | :--- | :--- |
| `GET` | `/monitor/logininfor/list` | `monitor:logininfor:list` | 分页 + `ipaddr`、`userName`、`status`、时间范围 | `{ code, msg, rows, total }` |
| `POST` | `/monitor/logininfor/export` | `monitor:logininfor:export` | 同列表 | Excel |
| `DELETE` | `/monitor/logininfor/{infoIds}` | `monitor:logininfor:remove` | — | `{ code, msg }` |
| `DELETE` | `/monitor/logininfor/clean` | `monitor:logininfor:remove` | — | `{ code, msg }` |
| `GET` | `/monitor/logininfor/unlock/{userName}` | `monitor:logininfor:unlock` | — | `{ code, msg }`（清 `pwd_err_cnt:{userName}`） |

#### 在线用户 `/monitor/online`

| 方法 | 路径 | 权限 | 查询/体 | 响应 |
| :--- | :--- | :--- | :--- | :--- |
| `GET` | `/monitor/online/list` | `monitor:online:list` | `ipaddr`、`userName` | `{ code, msg, rows, total }` |
| `DELETE` | `/monitor/online/{tokenId}` | `monitor:online:forceLogout` | — | `{ code, msg }` |

#### 服务监控

| 方法 | 路径 | 权限 | 响应 |
| :--- | :--- | :--- | :--- |
| `GET` | `/monitor/server` | `monitor:server:list` | `data`：Server（`cpu`/`mem`/`jvm`/`sys`/`sysFiles`） |

---

### 阶段 7：定时任务

#### 实体字段

**SysJob**：`jobId`、`jobName`、`jobGroup`、`invokeTarget`、`cronExpression`、`misfirePolicy`、`concurrent`、`status`；只读计算 `nextValidTime`。

**SysJobLog**：`jobLogId`、`jobName`、`jobGroup`、`invokeTarget`、`jobMessage`、`status`、`exceptionInfo`、`startTime`、`endTime`、`createTime`。

#### 任务 `/monitor/job`

| 方法 | 路径 | 权限 | 查询/体 | 响应 |
| :--- | :--- | :--- | :--- | :--- |
| `GET` | `/monitor/job/list` | `monitor:job:list` | 分页 + `jobName`、`jobGroup`、`status` | `{ code, msg, rows, total }` |
| `POST` | `/monitor/job/export` | `monitor:job:export` | 同列表 | Excel |
| `GET` | `/monitor/job/{jobId}` | `monitor:job:query` | — | `data: SysJob` |
| `POST` | `/monitor/job` | `monitor:job:add` | 体：SysJob | `{ code, msg }`；`invokeTarget` 须在白名单 |
| `PUT` | `/monitor/job` | `monitor:job:edit` | 体：SysJob | `{ code, msg }` |
| `PUT` | `/monitor/job/changeStatus` | `monitor:job:changeStatus` | 体：`{ jobId, status }` | `{ code, msg }` |
| `PUT` | `/monitor/job/run` | `monitor:job:changeStatus` | 体：`{ jobId, jobGroup? }` | `{ code, msg }` |
| `DELETE` | `/monitor/job/{jobIds}` | `monitor:job:remove` | — | `{ code, msg }` |

#### 任务日志 `/monitor/jobLog`

| 方法 | 路径 | 权限 | 查询/体 | 响应 |
| :--- | :--- | :--- | :--- | :--- |
| `GET` | `/monitor/jobLog/list` | `monitor:job:list` | 分页 + `jobName`、`jobGroup`、`status`、时间范围 | `{ code, msg, rows, total }` |
| `POST` | `/monitor/jobLog/export` | `monitor:job:export` | 同列表 | Excel |
| `GET` | `/monitor/jobLog/{jobLogId}` | `monitor:job:query` | — | `data: SysJobLog` |
| `DELETE` | `/monitor/jobLog/{jobLogIds}` | `monitor:job:remove` | — | `{ code, msg }` |
| `DELETE` | `/monitor/jobLog/clean` | `monitor:job:remove` | — | `{ code, msg }` |

---

## 1.3 验收样本

（本阶段跳过。后续用可访问的 RuoYi-Vue 服务对 `admin / admin123` 补贴：登录、`GET /getInfo`、`GET /getRouters`。）

---

## 差异表（阶段 8 联调填写）

| 路径 | Java 行为 | Nest 行为 | 处理 |
| :--- | :--- | :--- | :--- |
|  |  |  |  |
