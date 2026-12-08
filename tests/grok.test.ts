import { describe, expect, it, vi } from 'vitest';
import {
  DEFAULT_GROK_MODEL,
  XAI_CHAT_URL,
  createGrokCommentator,
  createMockCommentator,
} from '../src/grok/commentator';

const event = { kind: 'elimination' as const, summary: 'Polang', at: 1 };

describe('commentators', () => {
  it('speaks without touching the network', async () => {
    const fetchImpl = vi.fn();
    vi.stubGlobal('fetch', fetchImpl);
    const line = await createMockCommentator(() => 0).speak(event);
    expect(line.toLowerCase()).toContain('elimination');
    expect(line).toContain('Polang');
    expect(fetchImpl).not.toHaveBeenCalled();
    vi.unstubAllGlobals();
  });

  it('sends the key only as a bearer token to api.x.ai', async () => {
    const fetchImpl = vi.fn(async () => ({
      ok: true,
      status: 200,
      json: async () => ({ choices: [{ message: { content: '  What a finish.  ' } }] }),
    }));
    const commentator = createGrokCommentator({
      apiKey: 'test-key',
      fetchImpl: fetchImpl as unknown as typeof fetch,
    });
    await expect(commentator.speak(event)).resolves.toBe('What a finish.');
    expect(fetchImpl).toHaveBeenCalledOnce();
    const [url, init] = fetchImpl.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toBe(XAI_CHAT_URL);
    const headers = init.headers as Record<string, string>;
    expect(headers.Authorization).toBe('Bearer test-key');
    expect(JSON.parse(String(init.body))).toMatchObject({ model: DEFAULT_GROK_MODEL });
    expect(String(init.body)).not.toContain('test-key');
  });

  it('refuses to build a client without a key', () => {
    expect(() => createGrokCommentator({ apiKey: '   ' })).toThrow(/API key/);
  });

  it('surfaces an HTTP failure', async () => {
    const fetchImpl = vi.fn(async () => ({ ok: false, status: 401, json: async () => ({}) }));
    const commentator = createGrokCommentator({
      apiKey: 'nope',
      fetchImpl: fetchImpl as unknown as typeof fetch,
    });
    await expect(commentator.speak(event)).rejects.toThrow(/401/);
  });
});
