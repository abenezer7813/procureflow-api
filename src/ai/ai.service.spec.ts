import { ConfigService } from '@nestjs/config';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { AiService } from './ai.service.js';

const request = {
  id: 'req-1',
  title: 'Office chairs',
  status: 'submitted',
  totalAmount: 1000,
  supplierId: 'sup-1',
  items: [{ description: 'Chair', quantity: 5, unitPrice: 200 }],
};

function config(values: Record<string, string | undefined>) {
  return {
    get: (key: string) => values[key],
    getOrThrow: (key: string) => {
      const value = values[key];
      if (value === undefined) throw new Error(`missing ${key}`);
      return value;
    },
  } as unknown as ConfigService;
}

describe('AiService', () => {
  const originalFetch = globalThis.fetch;

  afterEach(() => {
    globalThis.fetch = originalFetch;
    vi.restoreAllMocks();
  });

  it('returns deterministic fallback when AI is disabled', async () => {
    const service = new AiService(config({ AI_ENABLED: 'false' }));

    const result = await service.analyzeRequest(request);

    expect(result.source).toBe('fallback');
    expect(result.riskLevel).toBe('low');
    expect(result.recommendation).toBe('approve');
  });

  it('falls back when the provider call fails', async () => {
    globalThis.fetch = vi.fn().mockRejectedValue(new Error('timeout')) as typeof fetch;
    const service = new AiService(config({ AI_ENABLED: 'true', AI_API_KEY: 'test-key' }));

    const result = await service.analyzeRequest(request);

    expect(result.source).toBe('fallback');
    expect(result.flags).toEqual([]);
  });

  it('returns normalized AI output when provider responds with JSON', async () => {
    globalThis.fetch = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({
        choices: [
          {
            message: {
              content: JSON.stringify({
                summary: 'Looks reasonable.',
                riskLevel: 'medium',
                flags: ['Check budget'],
                recommendation: 'review',
              }),
            },
          },
        ],
      }),
    } as Response) as typeof fetch;

    const service = new AiService(
      config({ AI_ENABLED: 'true', AI_API_KEY: 'test-key', AI_MODEL: 'gpt-4o-mini', AI_TIMEOUT_MS: '1000' }),
    );

    const result = await service.analyzeRequest(request);

    expect(result).toEqual({
      summary: 'Looks reasonable.',
      riskLevel: 'medium',
      flags: ['Check budget'],
      recommendation: 'review',
      source: 'ai',
    });
  });
});
