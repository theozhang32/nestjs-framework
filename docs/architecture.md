图 1 分层架构

```mermaid
flowchart TB
  client["管理端"]

  subgraph edge["接入层"]
    direction LR
    adapter["NodeAdapter"]
    validate["StandardSchemaValidationPipe"]
    ex["AllExceptionFilter"]
    resp["ResponseInterceptor"]
    swagger["Swagger"]
    pino["Pino"]
  end

  subgraph sec["安全层"]
    direction LR
    authn["认证<br/>JWT + 登录会话"]
    authz["授权<br/>PermissionPolicy"]
  end

  subgraph api["接口层"]
    direction LR
    mAuth["认证<br/>登录 注册 路由"]
    mSystem["系统<br/>用户 角色 部门 岗位<br/>权限 路由 字典 参数<br/>登录日志 操作日志 任务"]
    mNotice["通知"]
    mFile["文件"]
    mOnline["在线用户"]
    mHealth["健康检查"]
  end

  subgraph domain["领域层"]
    direction LR
    svc["Service"]
    scope["数据范围"]
    repo["Repository"]
  end

  subgraph infra["基础设施"]
    direction LR
    mysql[("MySQL")]
    cache[("缓存<br/>会话 验证码 字典")]
    disk[("上传目录")]
    schedule["定时调度"]
    cfg["配置"]
  end

  client --> adapter
  adapter --> validate --> authn --> authz
  authz --> mAuth
  authz --> mSystem
  authz --> mNotice
  authz --> mFile
  authz --> mOnline
  authz --> mHealth
  mAuth --> svc
  mSystem --> svc
  mNotice --> svc
  mFile --> svc
  mOnline --> svc
  svc --> scope --> repo
  repo --> mysql
  svc --> cache
  mFile --> disk
  mSystem --> schedule
```

图 2 登录

```mermaid
flowchart TD
  A([获取验证码]) --> B[提交账号、密码、验证码]
  B --> C{验证码正确}
  C -->|否| C1[记登录失败]
  C -->|是| D{错误次数已达上限}
  D -->|是| D1[记登录失败：账户锁定]
  D -->|否| E{账号与口令}
  E -->|已停用| E1[记登录失败]
  E -->|错误| E2[错误次数加一]
  E2 --> E3{达到上限}
  E3 -->|是| E4[账户锁定]
  E3 -->|否| E5[拒绝登录]
  E -->|通过| F[写入登录会话并签发 JWT]
  F --> G[清错误次数、更新登录 IP、记登录成功]
```

图 3 请求鉴权

```mermaid
flowchart TD
  H[携带 Bearer 调用接口] --> I{公开接口}
  I -->|是| Z[执行并返回]
  I -->|否| J{会话仍在且用户可用}
  J -->|否| J1[未登录]
  J -->|是| K{启用角色 is_root = 1}
  K -->|是| M[放行功能权限]
  K -->|否| L{接口要求}
  L -->|已登录即可| N[进入业务]
  L -->|指定权限码| L1{启用角色持有该权限码}
  L1 -->|否| L2[拒绝]
  L1 -->|是| N
  M --> N
  N --> Q{需要记操作日志}
  Q -->|是| Q1[写入 sys_oper_log]
  Q -->|否| Z
  Q1 --> Z
```

图 4 数据范围

```mermaid
flowchart TD
  S[用户、角色、部门的列表或树] --> R{启用角色 is_root = 1}
  R -->|是| ALL[不限制]
  R -->|否| AP{有角色持有本次权限码}
  AP -->|否| NONE[无数据]
  AP -->|是| SC{其中 data_scope = 1}
  SC -->|是| ALL
  SC -->|否| KIND{查询对象}

  KIND -->|用户| U2[2 自定义部门：sys_role_dept]
  KIND -->|用户| U3[3 本部门]
  KIND -->|用户| U4[4 本部门及下级]
  KIND -->|用户| U5[5 仅本人]
  U2 --> UOR[命中的范围取并集]
  U3 --> UOR
  U4 --> UOR
  U5 --> UOR

  KIND -->|部门| D2[2 自定义部门：sys_role_dept]
  KIND -->|部门| D35[3 或 5：本部门]
  KIND -->|部门| D4[4 本部门及下级]
  D2 --> DOR[命中的范围取并集]
  D35 --> DOR
  D4 --> DOR
```

图 5 组织与权限

```mermaid
erDiagram
  sys_dept ||--o{ sys_dept : parent_id
  sys_dept ||--o{ sys_user : dept_id
  sys_user ||--o{ sys_user_role : user_id
  sys_role ||--o{ sys_user_role : role_id
  sys_user ||--o{ sys_user_post : user_id
  sys_post ||--o{ sys_user_post : post_id
  sys_role ||--o{ sys_role_permission : role_id
  sys_permission ||--o{ sys_role_permission : permission_id
  sys_role ||--o{ sys_role_dept : role_id
  sys_dept ||--o{ sys_role_dept : dept_id
  sys_route ||--o{ sys_route : parent_id
  sys_permission ||--o{ sys_route : permission_id

  sys_dept {
    bigint dept_id PK
    bigint parent_id
    varchar ancestors
    varchar dept_name
    int order_num
    varchar leader
    varchar phone
    varchar email
    char status
    char del_flag
    varchar create_by
    datetime create_time
    varchar update_by
    datetime update_time
  }

  sys_user {
    bigint user_id PK
    bigint dept_id FK
    varchar user_name
    varchar nick_name
    varchar user_type
    varchar email
    varchar phonenumber
    char sex
    varchar avatar
    varchar password
    char status
    char del_flag
    varchar login_ip
    datetime login_date
    datetime pwd_update_date
    varchar create_by
    datetime create_time
    varchar update_by
    datetime update_time
    varchar remark
  }

  sys_post {
    bigint post_id PK
    varchar post_code
    varchar post_name
    int post_sort
    char status
    varchar create_by
    datetime create_time
    varchar update_by
    datetime update_time
    varchar remark
  }

  sys_role {
    bigint role_id PK
    varchar role_name
    varchar role_key
    tinyint is_root
    int role_sort
    char data_scope
    tinyint dept_check_strictly
    char status
    char del_flag
    varchar create_by
    datetime create_time
    varchar update_by
    datetime update_time
    varchar remark
  }

  sys_permission {
    bigint permission_id PK
    varchar code UK
    varchar name
    char status
  }

  sys_user_role {
    bigint user_id PK
    bigint role_id PK
  }

  sys_user_post {
    bigint user_id PK
    bigint post_id PK
  }

  sys_role_permission {
    bigint role_id PK
    bigint permission_id PK
  }

  sys_role_dept {
    bigint role_id PK
    bigint dept_id PK
  }

  sys_route {
    bigint route_id PK
    bigint parent_id
    varchar route_type
    varchar name UK
    varchar path
    varchar component
    varchar title
    varchar icon
    int order_num
    tinyint hide_in_menu
    bigint permission_id FK
    char status
  }
```

图 6 字典

```mermaid
erDiagram
  sys_dict_type ||--o{ sys_dict_data : dict_type

  sys_dict_type {
    bigint dict_id PK
    varchar dict_name
    varchar dict_type UK
    char status
    varchar create_by
    datetime create_time
    varchar update_by
    datetime update_time
    varchar remark
  }

  sys_dict_data {
    bigint dict_code PK
    int dict_sort
    varchar dict_label
    varchar dict_value
    varchar dict_type
    varchar css_class
    varchar list_class
    char is_default
    char status
    varchar create_by
    datetime create_time
    varchar update_by
    datetime update_time
    varchar remark
  }
```

图 7 通知已读

```mermaid
erDiagram
  sys_notice ||--o{ sys_notice_read : notice_id
  sys_user ||--o{ sys_notice_read : user_id

  sys_notice {
    int notice_id PK
    varchar notice_title
    char notice_type
    text notice_content
    char status
    varchar create_by
    datetime create_time
    varchar update_by
    datetime update_time
    varchar remark
  }

  sys_notice_read {
    bigint read_id PK
    int notice_id FK
    bigint user_id FK
    datetime read_time
  }

  sys_user {
    bigint user_id PK
  }
```

图 8 定时任务

```mermaid
erDiagram
  sys_job ||--o{ sys_job_log : "job_name, job_group"

  sys_job {
    bigint job_id PK
    varchar job_name PK
    varchar job_group PK
    varchar invoke_target
    varchar cron_expression
    varchar misfire_policy
    char concurrent
    char status
    varchar create_by
    datetime create_time
    varchar update_by
    datetime update_time
    varchar remark
  }

  sys_job_log {
    bigint job_log_id PK
    varchar job_name
    varchar job_group
    varchar invoke_target
    varchar job_message
    char status
    varchar exception_info
    datetime start_time
    datetime end_time
    datetime create_time
  }
```

图 9 独立表

```mermaid
erDiagram
  sys_config {
    int config_id PK
    varchar config_name
    varchar config_key
    varchar config_value
    char config_type
    varchar create_by
    datetime create_time
    varchar update_by
    datetime update_time
    varchar remark
  }

  sys_oper_log {
    bigint oper_id PK
    varchar title
    int business_type
    varchar method
    varchar request_method
    int operator_type
    varchar oper_name
    varchar dept_name
    varchar oper_url
    varchar oper_ip
    varchar oper_location
    varchar oper_param
    varchar json_result
    int status
    varchar error_msg
    datetime oper_time
    bigint cost_time
  }

  sys_logininfor {
    bigint info_id PK
    varchar user_name
    varchar ipaddr
    varchar login_location
    varchar browser
    varchar os
    char status
    varchar msg
    datetime login_time
  }
```
