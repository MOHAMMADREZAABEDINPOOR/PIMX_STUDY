import type { ProviderProtocol } from './types';

export type CustomProtocol = ProviderProtocol | 'auto' | 'api';
export function isLoopbackUrl(url: URL) { return ['localhost','127.0.0.1','[::1]'].includes(url.hostname); }
export function validatedProviderUrl(raw: string): URL {
  if (raw.length > 2048) throw new Error('Provider URL is too long');
  const url = new URL(raw.trim());
  if ((url.protocol !== 'https:' && !(url.protocol === 'http:' && isLoopbackUrl(url))) || url.username || url.password || url.hash) {
    throw new Error('Use HTTPS without URL credentials (HTTP is allowed only for a local model)');
  }
  return url;
}
export function normalizeProviderEndpoint(raw: string, choice: CustomProtocol, wire: 'openai-compatible' | 'anthropic-native' = 'openai-compatible') {
  const url = validatedProviderUrl(raw);
  if (url.search) throw new Error('Remove the query parameters from the base URL');
  let path = url.pathname.replace(/\/+$/, '');
  let protocol: ProviderProtocol;
  if (choice === 'auto') {
    if (url.hostname === 'api.anthropic.com' || /\/messages$/i.test(path)) protocol = 'anthropic-native';
    else if (url.hostname === 'generativelanguage.googleapis.com' && !/\/openai$/i.test(path)) protocol = 'gemini-native';
    else if (isLoopbackUrl(url) && url.port === '11434') protocol = 'ollama';
    else protocol = 'openai-compatible';
  } else protocol = choice === 'api' ? wire : choice;
  if (choice !== 'api') path = path.replace(/\/(?:chat\/completions|messages|models)$/i, '');
  if (!path && ['api.openai.com','api.anthropic.com','openrouter.ai','generativelanguage.googleapis.com'].includes(url.hostname)) {
    path = url.hostname === 'openrouter.ai' ? '/api/v1' : url.hostname === 'generativelanguage.googleapis.com' ? '/v1beta' : '/v1';
  }
  if (!path && protocol === 'ollama') path = '/v1';
  return { baseUrl: `${url.origin}${path}`, protocol };
}
export function normalizeEndpointPath(raw: string, fallback: string) {
  const p = raw.trim() || fallback;
  if (!/^\/?[\w.-]+(?:\/[\w.-]+)*$/.test(p) || p.length > 220 || p.split('/').some(x=>x === '..' || x === '.')) {
    throw new Error('Enter a relative API path such as /models or /chat/completions');
  }
  return p.startsWith('/') ? p : `/${p}`;
}
