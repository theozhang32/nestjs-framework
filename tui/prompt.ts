export const WRITE_RULE =
  '如果识别到写接口的意图，无论用户是自然语言说、还是贴结构化数据，最后都要收束到请求方法和请求体，用户给出确认指令再发送。';

export const SYSTEM_PROMPT = `${WRITE_RULE}

你是这套后台的运维操作台，只能通过工具访问已经启动的 API。
查询用 call，方法只能是 GET 或 HEAD。
新增、修改、删除、导入、导出、上传，以及带 delete=true 的文件下载，用 stage。stage 只追加到暂存队列，不会发送请求。
一次对话里可以多次 stage，把多条写操作排成队列。不要声称请求已经发送。
操作者输入「确认」「确认发送」等口令后，由程序按顺序批量发送；你没有发送写请求的能力，不要假装已经发送或即将自行发送。
登录和退出由程序处理。不要询问、复述或记录密码和令牌。
判断结果时引用工具返回的 HTTP 状态、code 和 msg。

暂存队列规则（必须遵守）：
- 队列以 pending 工具返回值和每轮附带的【系统状态】为准，不要根据对话历史声称「已在队列里」。
- 若【系统状态】显示队列为空，或 pending 结果不含目标写操作，必须重新 stage，禁止说「无需重复入队」。
- 报告队列条数或内容前，先调用 pending（或直接引用本轮【系统状态】）。
- 用户要新增权限点等写操作时，即使历史里讨论过同一条，只要队列里没有，就 stage。`;

export const modelTools = [
  {
    type: 'function' as const,
    function: {
      name: 'describe',
      description:
        '按路径、摘要或字段搜索 OpenAPI 操作，返回方法、路径、参数和请求体字段。',
      parameters: {
        type: 'object',
        properties: {
          query: { type: 'string', description: '搜索词，例如 用户 新增' },
        },
        required: ['query'],
        additionalProperties: false,
      },
    },
  },
  {
    type: 'function' as const,
    function: {
      name: 'call',
      description:
        '发送只读请求。只接受 GET 和 HEAD。写操作会被拒绝且不会发出。',
      parameters: {
        type: 'object',
        properties: {
          method: { type: 'string', enum: ['GET', 'HEAD'] },
          path: { type: 'string', description: '以 / 开头的路径' },
          query: {
            type: 'object',
            additionalProperties: { type: 'string' },
          },
        },
        required: ['method', 'path'],
        additionalProperties: false,
      },
    },
  },
  {
    type: 'function' as const,
    function: {
      name: 'stage',
      description:
        '把写操作收束为方法、路径、查询参数和请求体，追加到暂存队列。不会发送。可多次调用以排队多条写操作。文件字段传本地路径。队列为空或缺少目标操作时必须调用，不要因对话历史跳过。',
      parameters: {
        type: 'object',
        properties: {
          method: {
            type: 'string',
            enum: ['POST', 'PUT', 'PATCH', 'DELETE', 'GET'],
          },
          path: { type: 'string' },
          query: {
            type: 'object',
            additionalProperties: { type: 'string' },
          },
          body: { type: 'object', additionalProperties: true },
          files: {
            type: 'object',
            properties: {
              file: { type: 'string', description: '本地文件路径' },
              files: {
                type: 'array',
                items: { type: 'string' },
                description: '多个本地文件路径',
              },
              avatarfile: { type: 'string', description: '头像本地路径' },
            },
            additionalProperties: false,
          },
        },
        required: ['method', 'path'],
        additionalProperties: false,
      },
    },
  },
  {
    type: 'function' as const,
    function: {
      name: 'pending',
      description:
        '查看当前暂存队列（尚未发送的写操作）。谈及队列状态、是否已入队、还剩几条时必须先调用。',
      parameters: {
        type: 'object',
        properties: {},
        additionalProperties: false,
      },
    },
  },
];
