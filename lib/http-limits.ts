export const MAX_API_REQUEST = 12 * 1024 * 1024;
export const MAX_PROXY_ENVELOPE = MAX_API_REQUEST + 2 * 1024 * 1024;
export const MAX_API_RESPONSE = 2 * 1024 * 1024;
export const MAX_STUDY_OUTPUT = 48_000;

export class ByteLimitError extends Error {
  constructor() { super('Payload too large: byte limit exceeded'); }
}

export async function readLimitedText(source: Request | Response, limit: number, truncate = false): Promise<string> {
  const length = Number(source.headers.get('content-length'));
  if (length > limit && !truncate) { void source.body?.cancel().catch(() => undefined); throw new ByteLimitError(); }
  if (!source.body) return '';
  const reader = source.body.getReader(), decoder = new TextDecoder();
  let size = 0, text = '';
  try {
    while (true) {
      const { value, done } = await reader.read();
      if (done) return text + decoder.decode();
      if (size + value.byteLength > limit) {
        await reader.cancel();
        if (truncate) return text + decoder.decode(value.subarray(0, limit-size));
        throw new ByteLimitError();
      }
      size += value.byteLength;
      text += decoder.decode(value, { stream: true });
    }
  } finally { reader.releaseLock(); }
}
