import { URL } from 'node:url';

export type LlmConfig = {
  baseUrl: string;
  apiKey: string;
  model: string;
};

const LOCAL_HOSTS = new Set(['localhost', '127.0.0.1', '::1']);

/** 只允许访问本机 API，除非显式放开。 */
export function resolveApiUrl(env: NodeJS.ProcessEnv): URL {
  const url = new URL(env.OPS_API_URL ?? 'http://127.0.0.1:3000');
  const host = url.hostname.replace(/^\[|\]$/g, '');
  if (!LOCAL_HOSTS.has(host) && env.OPS_ALLOW_REMOTE !== '1') {
    throw new Error(`OPS_API_URL 只能指向本机，当前是 ${url.hostname}`);
  }
  return url;
}

export function resolveLlm(env: NodeJS.ProcessEnv): LlmConfig {
  const baseUrl = env.OPS_LLM_BASE_URL?.replace(/\/$/, '');
  const apiKey = env.OPS_LLM_API_KEY;
  const model = env.OPS_LLM_MODEL;
  if (!baseUrl || !apiKey || !model) {
    throw new Error('需要 OPS_LLM_BASE_URL、OPS_LLM_API_KEY、OPS_LLM_MODEL');
  }
  return { baseUrl, apiKey, model };
}

export function chatCompletionsUrl(baseUrl: string): string {
  if (baseUrl.endsWith('/chat/completions')) {
    return baseUrl;
  }
  return `${baseUrl}/chat/completions`;
}
