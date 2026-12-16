import type { OpsClient } from './client.js';
import { chatCompletionsUrl, type LlmConfig } from './config.js';
import { SYSTEM_PROMPT, modelTools } from './prompt.js';

type ToolCall = {
  id: string;
  type: 'function';
  function: { name: string; arguments: string };
};

type ChatMessage =
  | { role: 'system' | 'user'; content: string }
  | { role: 'assistant'; content: string | null; tool_calls?: ToolCall[] }
  | { role: 'tool'; tool_call_id: string; content: string };

const MAX_ROUNDS = 6;

export class Conversation {
  private messages: ChatMessage[] = [
    { role: 'system', content: SYSTEM_PROMPT },
  ];

  constructor(
    private readonly llm: LlmConfig,
    private readonly client: OpsClient,
  ) {}

  async turn(input: string): Promise<string[]> {
    const queueState = await this.client.pendingText();
    const status = queueState
      ? `【系统状态】当前暂存队列如下（以此为准，勿凭对话历史臆测）：\n${queueState}`
      : '【系统状态】当前暂存队列为空。若要执行写操作，必须重新 stage，不要声称已在队列中。';
    this.messages.push({ role: 'user', content: `${input}\n\n${status}` });
    const shown: string[] = [];
    for (let round = 0; round < MAX_ROUNDS; round += 1) {
      const assistant = await complete(this.llm, this.messages);
      this.messages.push(assistant);
      if (!assistant.tool_calls?.length) {
        if (assistant.content) {
          shown.push(assistant.content);
        }
        this.messages = trimHistory(this.messages);
        return shown;
      }
      for (const call of assistant.tool_calls) {
        const result = await runTool(this.client, call);
        this.messages.push({
          role: 'tool',
          tool_call_id: call.id,
          content: result,
        });
        if (call.function.name !== 'describe' && call.function.name !== 'pending') {
          shown.push(result);
        }
      }
    }
    shown.push('工具调用轮数已到上限，停在这里。');
    return shown;
  }
}

async function runTool(client: OpsClient, call: ToolCall): Promise<string> {
  try {
    const args = parseArgs(call.function.arguments);
    if (call.function.name === 'describe') {
      return client.describe(stringArg(args.query));
    }
    if (call.function.name === 'call') {
      return client.call({
        method: stringArg(args.method),
        path: stringArg(args.path),
        query: recordArg(args.query),
      });
    }
    if (call.function.name === 'stage') {
      return client.stage({
        method: stringArg(args.method),
        path: stringArg(args.path),
        query: recordArg(args.query),
        body: recordArg(args.body),
        files: filesArg(args.files),
      });
    }
    if (call.function.name === 'pending') {
      const card = await client.pendingText();
      return card ?? '没有待发送的请求';
    }
    return `没有这个工具 ${call.function.name}。请求未发送。`;
  } catch (error) {
    return error instanceof Error ? error.message : '工具参数无法解析';
  }
}

async function complete(
  llm: LlmConfig,
  messages: ChatMessage[],
): Promise<Extract<ChatMessage, { role: 'assistant' }>> {
  const response = await fetch(chatCompletionsUrl(llm.baseUrl), {
    method: 'POST',
    headers: {
      'content-type': 'application/json',
      authorization: `Bearer ${llm.apiKey}`,
    },
    body: JSON.stringify({
      model: llm.model,
      messages,
      tools: modelTools,
      temperature: 0,
    }),
  });
  const payload = (await response.json()) as {
    error?: { message?: string };
    choices?: {
      message?: { content?: string | null; tool_calls?: ToolCall[] };
    }[];
  };
  if (!response.ok) {
    throw new Error(
      payload.error?.message ?? `模型请求失败 HTTP ${response.status}`,
    );
  }
  const message = payload.choices?.[0]?.message;
  if (!message) {
    throw new Error('模型没有返回内容');
  }
  return {
    role: 'assistant',
    content: message.content ?? null,
    tool_calls: message.tool_calls,
  };
}

function parseArgs(raw: string): Record<string, unknown> {
  if (!raw) {
    return {};
  }
  const parsed = JSON.parse(raw) as unknown;
  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
    return {};
  }
  return parsed as Record<string, unknown>;
}

function stringArg(value: unknown): string {
  return typeof value === 'string' ? value : '';
}

function recordArg(value: unknown): Record<string, unknown> | undefined {
  if (typeof value === 'string' && value) {
    return recordArg(JSON.parse(value) as unknown);
  }
  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    return undefined;
  }
  return value as Record<string, unknown>;
}

function filesArg(value: unknown):
  | {
      file?: string;
      files?: string[];
      avatarfile?: string;
    }
  | undefined {
  const record = recordArg(value);
  if (!record) {
    return undefined;
  }
  return {
    file: typeof record.file === 'string' ? record.file : undefined,
    avatarfile:
      typeof record.avatarfile === 'string' ? record.avatarfile : undefined,
    files: Array.isArray(record.files)
      ? record.files.filter((item) => typeof item === 'string')
      : undefined,
  };
}

function trimHistory(messages: ChatMessage[]): ChatMessage[] {
  const system = messages[0];
  let rest = messages.slice(1);
  while (rest.length > 30) {
    const nextUser = rest.findIndex(
      (message, index) => index > 0 && message.role === 'user',
    );
    if (nextUser <= 0) {
      break;
    }
    rest = rest.slice(nextUser);
  }
  return [system, ...rest];
}
