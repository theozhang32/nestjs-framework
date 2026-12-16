import * as p from '@clack/prompts';
import ora from 'ora';
import pc from 'picocolors';

export { isCancel } from '@clack/prompts';

export function showIntro(baseUrl: string, loggedIn: boolean): void {
  p.intro(pc.bgCyan(pc.black(' 运维操作台 ')));
  p.log.info(`${pc.dim('API')}  ${pc.cyan(baseUrl)}`);
  p.log.info(
    loggedIn
      ? pc.green('已有登录会话')
      : pc.yellow('尚未登录 — 输入「登录」开始'),
  );
  p.note(
    [
      '自由输入交给助手；写操作会先暂存',
      `确认发送：${pc.bold('确认')} / ${pc.bold('确认发送')}`,
      `丢弃暂存：${pc.bold('清空')} · 离开：${pc.bold('退出')}`,
    ].join('\n'),
    '快捷口令',
  );
}

export function showOutro(): void {
  p.outro(pc.dim('已退出操作台'));
}

/** 主循环读一行；Ctrl+C / 取消返回 symbol。 */
export async function promptLine(): Promise<string | symbol> {
  return p.text({
    message: '你',
    placeholder: '登录 · 查询 · 确认发送 · 退出',
  });
}

export async function promptLogin(input: {
  presetName?: string;
  captchaQuestion?: string;
  captchaEnabled: boolean;
}): Promise<{ username: string; password: string; code: string } | symbol> {
  if (input.captchaQuestion) {
    p.note(input.captchaQuestion, '验证码算式');
  }

  let username = input.presetName?.trim() ?? '';
  if (!username) {
    const name = await p.text({
      message: '用户名',
      placeholder: 'admin',
      validate: (value) => (value.trim() ? undefined : '请输入用户名'),
    });
    if (p.isCancel(name)) {
      return name;
    }
    username = name.trim();
  } else {
    p.log.step(`用户名 ${pc.cyan(username)}`);
  }

  const password = await p.password({
    message: '密码',
    validate: (value) => (value ? undefined : '请输入密码'),
  });
  if (p.isCancel(password)) {
    return password;
  }

  let code = '';
  if (input.captchaEnabled) {
    const captcha = await p.text({
      message: '验证码',
      validate: (value) => (value.trim() ? undefined : '请输入验证码'),
    });
    if (p.isCancel(captcha)) {
      return captcha;
    }
    code = captcha.trim();
  }

  return { username, password, code };
}

export async function confirmCommit(queueCard: string): Promise<boolean | symbol> {
  p.note(queueCard, '待发送队列');
  return p.confirm({
    message: '按顺序发送以上写操作？',
    initialValue: true,
  });
}

export async function confirmClear(queueCard: string): Promise<boolean | symbol> {
  p.note(queueCard, '将丢弃的暂存');
  return p.confirm({
    message: '清空全部暂存？',
    initialValue: false,
  });
}

export function printBlocks(blocks: string[]): void {
  for (const block of blocks) {
    const painted = colorizeBlock(block);
    if (looksLikeError(block)) {
      p.log.error(painted);
    } else if (looksLikeSuccess(block)) {
      p.log.success(painted);
    } else {
      p.log.message(painted);
    }
  }
}

export function printError(error: unknown): void {
  const message = error instanceof Error ? error.message : String(error);
  p.log.error(pc.red(message));
}

export function cancelled(): void {
  p.cancel('已取消');
}

/** 长等待（模型回合、批量发送）用 ora；与 clack 提示错开使用。 */
export async function withSpinner<T>(
  label: string,
  work: () => Promise<T>,
): Promise<T> {
  const spinner = ora({ text: label, color: 'cyan' }).start();
  try {
    const result = await work();
    spinner.succeed(pc.dim(label));
    return result;
  } catch (error) {
    spinner.fail(pc.red(label));
    throw error;
  }
}

function colorizeBlock(block: string): string {
  return block
    .split('\n')
    .map((line) => {
      if (/^HTTP\s+[45]\d\d\b/.test(line) || /\bcode\s+[1-9]\d*\b/i.test(line)) {
        return pc.red(line);
      }
      if (/^HTTP\s+2\d\d\b/.test(line) || /\bcode\s+0\b/i.test(line)) {
        return pc.green(line);
      }
      if (/^#\d+\b/.test(line) || /^POST\b|^PUT\b|^PATCH\b|^DELETE\b/.test(line)) {
        return pc.cyan(line);
      }
      if (/等待确认|暂存|没有待发送/.test(line)) {
        return pc.yellow(line);
      }
      if (/全部发送完成|已清空|操作成功/.test(line)) {
        return pc.green(line);
      }
      return line;
    })
    .join('\n');
}

function looksLikeError(block: string): boolean {
  return (
    /发送失败|业务失败|请求失败|HTTP\s+[45]\d\d/.test(block) ||
    /\bcode\s+[1-9]\d*\b/i.test(block)
  );
}

function looksLikeSuccess(block: string): boolean {
  return /全部发送完成|已清空|操作成功|HTTP\s+2\d\d/.test(block);
}
