import type { OverlayEvent } from '../types';

/** Flagship model on the OpenAI-compatible xAI chat completions API. */
export const DEFAULT_GROK_MODEL = 'grok-4.7';

export const XAI_CHAT_URL = 'https://api.x.ai/v1/chat/completions';

export interface Commentator {
  speak(event: OverlayEvent): Promise<string>;
}

export interface GrokCommentatorOptions {
  apiKey: string;
  model?: string;
  /** Override for tests. Defaults to https://api.x.ai/v1/chat/completions. */
  url?: string;
  fetchImpl?: typeof fetch;
}

interface ChatCompletion {
  choices?: Array<{ message?: { content?: string | null } }>;
}

/**
 * Built-in lines. Used when no API key is configured so the demo still speaks.
 * This function never touches the network.
 */
export function createMockCommentator(random: () => number = Math.random): Commentator {
  const lines: Record<OverlayEvent['kind'], string[]> = {
    rank: [
      'The board just shifted.',
      'Scores are moving on the wall.',
      'A new order is settling in.',
    ],
    elimination: [
      'That is an elimination.',
      'One more name is out of the match.',
      'The field gets smaller.',
    ],
    gift: [
      'A gift just hit the stage.',
      'Someone is spending for their anchor.',
      'The ticker has a new drop.',
    ],
    score: ['The total is climbing.', 'The room is adding up.', 'Fire score keeps rising.'],
  };
  return {
    async speak(event) {
      const choices = lines[event.kind];
      const index = Math.min(choices.length - 1, Math.floor(random() * choices.length));
      const detail = event.summary ? ` ${event.summary}` : '';
      return `${choices[index]}${detail}`.trim();
    },
  };
}

/**
 * One-line commentary from the xAI API. The key is sent only as a Bearer token
 * to `url` (api.x.ai by default). Nothing is stored by this module.
 */
export function createGrokCommentator(options: GrokCommentatorOptions): Commentator {
  const apiKey = options.apiKey.trim();
  if (!apiKey) throw new Error('createGrokCommentator requires an API key');
  const fetchImpl = options.fetchImpl ?? fetch;
  const url = options.url ?? XAI_CHAT_URL;
  const model = options.model ?? DEFAULT_GROK_MODEL;

  return {
    async speak(event) {
      const response = await fetchImpl(url, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${apiKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          model,
          temperature: 0.7,
          max_tokens: 80,
          messages: [
            {
              role: 'system',
              content:
                'You are a concise live-stream commentator. Reply with one short sentence. No hashtags, no quotes, no preamble.',
            },
            {
              role: 'user',
              content: JSON.stringify({ kind: event.kind, summary: event.summary }),
            },
          ],
        }),
      });
      if (!response.ok) {
        throw new Error(`Grok commentator failed (${response.status})`);
      }
      const payload = (await response.json()) as ChatCompletion;
      const text = payload.choices?.[0]?.message?.content?.trim();
      if (!text) throw new Error('Grok commentator returned an empty line');
      return text;
    },
  };
}
