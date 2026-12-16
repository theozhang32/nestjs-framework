import 'dotenv/config';
import { join } from 'node:path';
import { OpsClient } from './client.js';
import { isConfirmLine } from './confirm.js';
import { resolveApiUrl, resolveLlm } from './config.js';
import { Conversation } from './llm.js';
import {
  cancelled,
  confirmClear,
  confirmCommit,
  isCancel,
  printBlocks,
  printError,
  promptLine,
  promptLogin,
  showIntro,
  showOutro,
  withSpinner,
} from './ui.js';

const root = import.meta.dirname;

async function main(): Promise<void> {
  const baseUrl = resolveApiUrl(process.env);
  const llm = resolveLlm(process.env);
  const client = new OpsClient(
    baseUrl,
    join(root, '.session.json'),
    join(root, '.pending.json'),
    join(root, '.downloads'),
  );
  const loggedIn = await client.loadSession();
  await withSpinner('加载 OpenAPI 目录', () => client.loadCatalog());
  const conversation = new Conversation(llm, client);
  showIntro(baseUrl.origin, loggedIn);

  for (;;) {
    const line = await promptLine();
    if (isCancel(line)) {
      cancelled();
      showOutro();
      return;
    }
    const text = line.trim();
    if (!text) {
      continue;
    }
    if (text === '退出' || text.toLowerCase() === 'quit' || text.toLowerCase() === 'exit') {
      showOutro();
      return;
    }
    try {
      const output = await handle(client, conversation, text);
      if (output.length > 0) {
        printBlocks(output);
      }
    } catch (error) {
      printError(error);
    }
  }
}

async function handle(
  client: OpsClient,
  conversation: Conversation,
  line: string,
): Promise<string[]> {
  const loginName = line.match(/^(?:登录|login)(?:\s+(\S+))?$/i);
  if (loginName) {
    return login(client, loginName[1]);
  }
  if (line === '退出登录' || line.toLowerCase() === 'logout') {
    return [
      await withSpinner('退出登录', () => client.logout()),
    ];
  }
  if (line === '清空') {
    return clearPending(client);
  }
  if (isConfirmLine(line)) {
    return commitPending(client);
  }
  return withSpinner('助手处理中', () => conversation.turn(line));
}

async function login(
  client: OpsClient,
  presetName?: string,
): Promise<string[]> {
  const captcha = await withSpinner('获取验证码', () => client.captcha());
  const credentials = await promptLogin({
    presetName,
    captchaQuestion: captcha.question,
    captchaEnabled: captcha.enabled,
  });
  if (isCancel(credentials)) {
    cancelled();
    return [];
  }
  return [
    await withSpinner('登录中', () =>
      client.login({
        username: credentials.username,
        password: credentials.password,
        code: credentials.code,
        uuid: captcha.uuid,
      }),
    ),
  ];
}

async function clearPending(client: OpsClient): Promise<string[]> {
  const card = await client.pendingText();
  if (!card) {
    return ['没有待发送的请求'];
  }
  const ok = await confirmClear(card);
  if (isCancel(ok)) {
    cancelled();
    return [];
  }
  if (!ok) {
    return ['已取消清空'];
  }
  return [await client.clearPending()];
}

async function commitPending(client: OpsClient): Promise<string[]> {
  const card = await client.pendingText();
  if (!card) {
    return [
      '没有待发送的请求。若刚才只是在对话里提到过写操作，请先让助手再次 stage，再输入 确认发送。',
    ];
  }
  const ok = await confirmCommit(card);
  if (isCancel(ok)) {
    cancelled();
    return [];
  }
  if (!ok) {
    return ['已取消发送'];
  }
  return [await withSpinner('按序发送暂存', () => client.commit())];
}

try {
  await main();
} catch (error) {
  printError(error);
  process.exitCode = 1;
}
